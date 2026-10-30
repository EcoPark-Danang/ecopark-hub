import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Prisma } from '@generated/prisma/client.js';
import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';
import { EmailDeliveryService } from '@infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '@infrastructure/mail/mail-template.service.js';
import { mailIdempotencyKey } from '@infrastructure/mail/mailer.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';
import { getInvitationExpiryHours } from '@shared/invitation/invitation.config.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';

import { BusinessesMapper } from './businesses.mapper.js';
import { BusinessesRepository } from './businesses.repository.js';

export type CreateBusinessInput = {
  name: string;
  taxCode: string;
  email: string;
  phone: string;
  address: string;
  zoneId: number;
  operatingStatus: 'active' | 'temporarily_closed' | 'closed';
  isFdi?: boolean | undefined;
  reportCycleTypeId?: number | undefined;
};

@Injectable()
export class BusinessesService {
  constructor(
    @Inject(BusinessesRepository)
    private readonly businessesRepository: BusinessesRepository,
    @Inject(AccountTokensService)
    private readonly accountTokens: AccountTokensService,
    @Inject(EmailDeliveryService) private readonly mailer: EmailDeliveryService,
    @Inject(MailTemplateService)
    private readonly mailTemplates: MailTemplateService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
    @Inject(BusinessesMapper)
    private readonly businessesMapper: BusinessesMapper,
  ) {}

  async create(input: CreateBusinessInput, actorId: number) {
    const data = {
      name: input.name,
      taxCode: input.taxCode,
      email: input.email,
      phone: input.phone,
      address: input.address,
      zoneId: input.zoneId,
      operatingStatus: input.operatingStatus,
      ...(input.isFdi === undefined ? {} : { isFdi: input.isFdi }),
      ...(input.reportCycleTypeId === undefined
        ? {}
        : { reportCycleTypeId: input.reportCycleTypeId }),
      createdById: actorId,
      updatedById: actorId,
    };

    return this.businessesRepository.createWithAudit(data, {
      actorId,
      action: 'business.created',
      entityType: 'business',
    });
  }

  async invite(
    businessId: number,
    actorId: number,
  ): Promise<{ status: 'sent' }> {
    const business =
      await this.businessesRepository.findForInvitation(businessId);

    const user =
      business.user ??
      (await this.businessesRepository.createBusinessUser({
        email: business.email ?? '',
        fullName: business.name,
        role: 'business',
        status: 'invited',
        businessId: business.id,
      }));
    const expiresInHours = getInvitationExpiryHours(this.config);
    const token = await this.accountTokens.issueActivationToken(
      user.id,
      actorId,
      new Date(Date.now() + expiresInHours * 60 * 60 * 1000),
    );

    const webOrigin =
      this.config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3001';
    const activationUrl = `${webOrigin}/kich-hoat?token=${token}`;
    const template = this.mailTemplates.renderWelcome({
      name: business.name,
      activationUrl,
      expiresInHours,
    });
    await this.mailer.send({
      to: business.email ?? user.email,
      idempotencyKey: mailIdempotencyKey('activation', activationUrl),
      subject: 'Kích hoạt tài khoản Ecopark Hub',
      text: template.text,
      html: template.html,
    });
    await this.audit.record({
      actorId,
      action: 'business.invitation_sent',
      entityType: 'business',
      entityId: business.id,
      metadata: { userId: user.id },
    });

    return { status: 'sent' };
  }

  async findAll(params?: {
    search?: string | undefined;
    zoneId?: number | undefined;
    status?: string | undefined;
    page?: number;
    limit?: number;
  }) {
    const where: Record<string, unknown> = { deletedAt: null };
    if (params?.zoneId) {
      where.zoneId = params.zoneId;
    }
    if (params?.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { taxCode: { contains: params.search } },
        { email: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const businessWhere = where as Prisma.BusinessWhereInput;
    const now = new Date();
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const skip = (page - 1) * limit;
    const statusWhere = (status: string): Prisma.BusinessWhereInput => {
      if (status === 'uninvited') return { user: { is: null } };
      if (status === 'disabled')
        return { user: { is: { status: 'disabled' } } };
      if (status === 'active') {
        return { user: { is: { status: 'active', onboardedAt: null } } };
      }
      if (status === 'onboarded') {
        return {
          user: { is: { status: 'active', onboardedAt: { not: null } } },
        };
      }
      if (status === 'invited') {
        return {
          user: {
            is: {
              status: 'invited',
              accountTokens: {
                some: {
                  purpose: 'activation',
                  consumedAt: null,
                  revokedAt: null,
                  expiresAt: { gt: now },
                },
              },
            },
          },
        };
      }
      return {
        user: {
          is: {
            status: 'invited',
            accountTokens: {
              none: {
                purpose: 'activation',
                consumedAt: null,
                revokedAt: null,
                expiresAt: { gt: now },
              },
            },
          },
        },
      };
    };
    const filteredWhere =
      params?.status && params.status !== 'all'
        ? { AND: [businessWhere, statusWhere(params.status)] }
        : businessWhere;
    const [
      businesses,
      total,
      overallTotal,
      uninvited,
      invited,
      active,
      disabled,
    ] = await Promise.all([
      this.businessesRepository.findPage(filteredWhere, skip, limit),
      this.businessesRepository.count(filteredWhere),
      this.businessesRepository.count(businessWhere),
      this.businessesRepository.count({ ...businessWhere, user: { is: null } }),
      this.businessesRepository.count({
        ...businessWhere,
        user: { is: { status: 'invited' } },
      }),
      this.businessesRepository.count({
        ...businessWhere,
        user: { is: { status: 'active' } },
      }),
      this.businessesRepository.count({
        ...businessWhere,
        user: { is: { status: 'disabled' } },
      }),
    ]);

    const items = businesses.map((business) =>
      this.businessesMapper.toListItem(business, now),
    );

    return {
      items,
      total,
      stats: {
        total: overallTotal,
        uninvited,
        invited,
        active,
        disabled,
      },
      pagination: buildOffsetPaginationMeta(total, {
        page,
        limit,
      }),
    };
  }
}
