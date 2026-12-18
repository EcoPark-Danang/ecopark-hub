import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  type BusinessDetail,
  type BusinessOverview,
  ERROR_CATALOG,
} from '@ecopark-hub/api-contract';

import { EmailDeliveryService } from '@infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '@infrastructure/mail/mail-template.service.js';
import { mailIdempotencyKey } from '@infrastructure/mail/mailer.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { getInvitationExpiryHours } from '@shared/invitation/invitation.config.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';
import {
  cycleRejectionError,
  isCycleRejection,
} from '@shared/report-periods/cycle-change-errors.js';

import { BUSINESS_AUDIT_ACTIONS } from './businesses.constants.js';
import { BusinessesMapper } from './businesses.mapper.js';
import { BUSINESS_MESSAGES } from './businesses.messages.js';
import {
  type BusinessDetailActor,
  BusinessesRepository,
} from './businesses.repository.js';
import type { BusinessesQueryDto } from './dto/businesses-query.dto.js';
import type { CreateBusinessDto } from './dto/create-business.dto.js';
import type { SendInvitationDto } from './dto/send-invitation.dto.js';
import type { UpdateBusinessDto } from './dto/update-business.dto.js';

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
    @Inject(BusinessesMapper)
    private readonly businessesMapper: BusinessesMapper,
  ) {}

  async getById(
    businessId: number,
    actor: BusinessDetailActor,
  ): Promise<BusinessDetail> {
    const business = await this.businessesRepository.findDetail(
      businessId,
      actor,
    );
    if (!business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: BUSINESS_MESSAGES.notFound,
        status: 404,
      });
    }
    return this.businessesMapper.toDetail(business);
  }

  async getOverview(
    businessId: number,
    actor: BusinessDetailActor,
  ): Promise<BusinessOverview> {
    const business = await this.businessesRepository.findOverview(
      businessId,
      actor,
    );
    if (!business) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: BUSINESS_MESSAGES.notFound,
        status: 404,
      });
    }
    return this.businessesMapper.toOverview(business);
  }

  async create(input: CreateBusinessDto, actorId: number) {
    if (await this.businessesRepository.findByTaxCode(input.taxCode)) {
      throw new AppError({
        code: ErrorCode.TAX_CODE_TAKEN,
        message: ERROR_CATALOG.TAX_CODE_TAKEN.message,
        status: 409,
      });
    }
    const outcome = await this.businessesRepository.createWithAudit(
      input,
      actorId,
      {
        actorId,
        action: BUSINESS_AUDIT_ACTIONS.created,
        entityType: 'business',
      },
    );
    if (outcome.status !== 'created') throw cycleRejectionError(outcome);
    // A new business has no reports, so its cycle is never locked yet.
    return this.businessesMapper.toMutationResult(outcome.business, null);
  }

  async update(
    businessId: number,
    input: UpdateBusinessDto,
    actorId: number,
    actorRole: string,
  ) {
    const outcome = await this.businessesRepository.updateWithAudit(
      businessId,
      input,
      actorId,
      { requireNoUser: actorRole === 'data_entry', now: new Date(Date.now()) },
      {
        actorId,
        action: BUSINESS_AUDIT_ACTIONS.updated,
        entityType: 'business',
      },
    );
    if (isCycleRejection(outcome)) throw cycleRejectionError(outcome);
    if (outcome.status === 'not_found') {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: BUSINESS_MESSAGES.notFound,
        status: 404,
      });
    }
    if (outcome.status === 'forbidden') {
      throw new AppError({
        code: ErrorCode.FORBIDDEN,
        message: BUSINESS_MESSAGES.editLinkedBusiness,
        status: 403,
      });
    }
    return this.businessesMapper.toMutationResult(
      outcome.business,
      outcome.reportCycleLockedYear,
    );
  }

  async remove(businessId: number, actorId: number) {
    const deleted = await this.businessesRepository.softDeleteWithAudit(
      businessId,
      actorId,
      {
        actorId,
        action: BUSINESS_AUDIT_ACTIONS.deleted,
        entityType: 'business',
      },
    );
    if (deleted.status === 'not_found') {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: BUSINESS_MESSAGES.notFound,
        status: 404,
      });
    }
    if (deleted.status === 'blocked') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: BUSINESS_MESSAGES.deletionBlocked,
        status: 409,
      });
    }
    return {
      id: deleted.id,
      deletedAt: deleted.deletedAt.toISOString(),
    };
  }

  async invite(
    businessId: number,
    actorId: number,
    input: SendInvitationDto = {},
  ): Promise<{ status: 'sent' }> {
    const expiresInHours = getInvitationExpiryHours(this.config);
    const { rawToken, tokenHash } = this.accountTokens.createRawToken();
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
    const invitation = await this.businessesRepository.inviteWithAudit({
      businessId,
      actorId,
      rawToken,
      tokenHash,
      expiresAt,
      event: {
        actorId,
        action: BUSINESS_AUDIT_ACTIONS.invitationSent,
        entityType: 'business',
      },
      ...(input.email === undefined ? {} : { email: input.email }),
    });
    if (invitation.status === 'not_found') {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: BUSINESS_MESSAGES.notFound,
        status: 404,
      });
    }
    if (invitation.status === 'missing_email') {
      throw new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: BUSINESS_MESSAGES.missingInvitationEmail,
        status: 400,
        details: {
          issues: [
            {
              path: 'email',
              message: BUSINESS_MESSAGES.missingInvitationEmail,
            },
          ],
        },
      });
    }
    if (invitation.status === 'email_locked') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: BUSINESS_MESSAGES.invitationEmailLocked,
        status: 409,
      });
    }

    const webOrigin =
      this.config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3001';
    const activationUrl = `${webOrigin}/kich-hoat?token=${invitation.rawToken}`;
    const template = this.mailTemplates.renderWelcome({
      name: invitation.businessName,
      activationUrl,
      expiresInHours,
    });
    await this.mailer.send({
      to: invitation.businessEmail || invitation.userEmail,
      idempotencyKey: mailIdempotencyKey('activation', activationUrl),
      subject: BUSINESS_MESSAGES.invitationSubject,
      text: template.text,
      html: template.html,
    });
    return { status: 'sent' };
  }

  async findAll(query: BusinessesQueryDto) {
    const now = new Date(Date.now());
    const skip = (query.page - 1) * query.limit;
    const baseQuery = { search: query.search, zoneId: query.zoneId };

    const [
      businesses,
      total,
      baseTotal,
      uninvited,
      pending,
      activated,
      disabled,
    ] = await Promise.all([
      this.businessesRepository.findPage(query, now, skip, query.limit),
      this.businessesRepository.countFiltered(query, now),
      this.businessesRepository.countBase(baseQuery),
      this.businessesRepository.countByStatus(baseQuery, 'uninvited', now),
      this.businessesRepository.countByStatus(baseQuery, 'pending', now),
      this.businessesRepository.countByStatus(baseQuery, 'activated', now),
      this.businessesRepository.countByStatus(baseQuery, 'disabled', now),
    ]);

    const lockedYears = await this.businessesRepository.findCycleLockedYears(
      businesses.map((business) => business.id),
      now,
    );
    const items = businesses.map((business) =>
      this.businessesMapper.toListItem(
        business,
        now,
        lockedYears.get(business.id) ?? null,
      ),
    );

    return {
      items,
      total,
      stats: {
        total: baseTotal,
        uninvited,
        pending,
        activated,
        disabled,
      },
      pagination: buildOffsetPaginationMeta(total, {
        page: query.page,
        limit: query.limit,
      }),
    };
  }
}
