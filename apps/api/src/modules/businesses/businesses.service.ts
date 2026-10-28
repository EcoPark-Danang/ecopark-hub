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
}
