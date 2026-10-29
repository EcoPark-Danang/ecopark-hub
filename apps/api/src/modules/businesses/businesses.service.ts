import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Mailer } from '@infrastructure/mail/mailer.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';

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
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AccountTokensService)
    private readonly accountTokens: AccountTokensService,
    @Inject(Mailer) private readonly mailer: Mailer,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  create(input: CreateBusinessInput, actorId: number) {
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

    return this.prisma.business.create({
      data,
    });
  }

  async invite(
    businessId: number,
    actorId: number,
  ): Promise<{ status: 'sent' }> {
    const business = await this.prisma.business.findFirstOrThrow({
      where: { id: businessId, deletedAt: null },
      include: { user: true },
    });

    const user =
      business.user ??
      (await this.prisma.user.create({
        data: {
          email: business.email ?? '',
          fullName: business.name,
          role: 'business',
          status: 'invited',
          businessId: business.id,
        },
      }));
    const token = await this.accountTokens.issueActivationToken(
      user.id,
      actorId,
      new Date(Date.now() + 72 * 60 * 60 * 1000),
    );

    const webOrigin =
      this.config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3001';
    const activationUrl = `${webOrigin}/kich-hoat?token=${token}`;
    await this.mailer.send({
      to: business.email ?? user.email,
      subject: 'Kích hoạt tài khoản Ecopark Hub',
      text: `Mở liên kết để kích hoạt tài khoản: ${activationUrl}`,
      html: `<p>Mở liên kết để kích hoạt tài khoản Ecopark Hub.</p><p><a href="${activationUrl}">Kích hoạt tài khoản</a></p>`,
    });

    return { status: 'sent' };
  }

  async findAll(params?: {
    search?: string | undefined;
    zoneId?: number | undefined;
    status?: string | undefined;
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

    const businesses = await this.prisma.business.findMany({
      where,
      include: {
        zone: true,
        user: {
          include: {
            accountTokens: {
              where: {
                purpose: 'activation',
                consumedAt: null,
                revokedAt: null,
              },
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();

    const items = businesses.map((b) => {
      let invitationStatus:
        | 'uninvited'
        | 'invited'
        | 'expired'
        | 'active'
        | 'onboarded'
        | 'disabled' = 'uninvited';
      const user = b.user;
      if (!user) {
        invitationStatus = 'uninvited';
      } else if (user.status === 'disabled') {
        invitationStatus = 'disabled';
      } else if (user.status === 'active') {
        invitationStatus = user.onboardedAt ? 'onboarded' : 'active';
      } else if (user.status === 'invited') {
        const activeToken = user.accountTokens[0];
        if (activeToken && activeToken.expiresAt > now) {
          invitationStatus = 'invited';
        } else {
          invitationStatus = 'expired';
        }
      }

      return {
        id: b.id,
        name: b.name,
        taxCode: b.taxCode,
        email: b.email,
        phone: b.phone,
        address: b.address,
        zoneId: b.zoneId,
        zoneName: b.zone.name,
        operatingStatus: b.operatingStatus,
        isFdi: b.isFdi,
        invitationStatus,
        invitedAt: user?.createdAt?.toISOString() ?? null,
        onboardedAt: user?.onboardedAt?.toISOString() ?? null,
        createdAt: b.createdAt.toISOString(),
      };
    });

    const filteredItems =
      params?.status && params.status !== 'all'
        ? items.filter((item) => item.invitationStatus === params.status)
        : items;

    return {
      items: filteredItems,
      total: filteredItems.length,
      stats: {
        total: items.length,
        uninvited: items.filter((item) => item.invitationStatus === 'uninvited')
          .length,
        invited: items.filter(
          (item) =>
            item.invitationStatus === 'invited' ||
            item.invitationStatus === 'expired',
        ).length,
        active: items.filter(
          (item) =>
            item.invitationStatus === 'active' ||
            item.invitationStatus === 'onboarded',
        ).length,
      },
    };
  }
}
