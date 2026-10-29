import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Mailer } from '@infrastructure/mail/mailer.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

export type CreateUserInput = {
  email: string;
  fullName: string;
  role: 'admin' | 'officer' | 'viewer' | 'data_entry';
  phone?: string | undefined;
};

@Injectable()
export class UsersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AccountTokensService)
    private readonly accountTokens: AccountTokensService,
    @Inject(Mailer) private readonly mailer: Mailer,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  async findAll(params?: { search?: string; status?: string; role?: string }) {
    const where: Record<string, unknown> = {
      deletedAt: null,
      role: { not: 'business' },
    };
    if (params?.status && params.status !== 'all') where.status = params.status;
    if (params?.role && params.role !== 'all') where.role = params.role;
    if (params?.search) {
      where.OR = [
        { fullName: { contains: params.search, mode: 'insensitive' } },
        { email: { contains: params.search, mode: 'insensitive' } },
        { phone: { contains: params.search } },
      ];
    }

    const users = await this.prisma.user.findMany({
      where,
      include: {
        accountTokens: {
          where: { purpose: 'activation', consumedAt: null, revokedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        officerAssignments: { select: { zoneId: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    const now = new Date();
    const items = users.map((user) => ({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      phone: user.phone,
      zoneIds: user.officerAssignments.map((assignment) => assignment.zoneId),
      invitedAt:
        user.status === 'invited' ? user.createdAt.toISOString() : null,
      onboardedAt: user.onboardedAt?.toISOString() ?? null,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      invitationExpired:
        user.status === 'invited' &&
        (!user.accountTokens[0] || user.accountTokens[0].expiresAt <= now),
      createdAt: user.createdAt.toISOString(),
    }));

    return {
      items,
      total: items.length,
      stats: {
        total: users.length,
        invited: users.filter((user) => user.status === 'invited').length,
        active: users.filter((user) => user.status === 'active').length,
        disabled: users.filter((user) => user.status === 'disabled').length,
      },
    };
  }

  async create(input: CreateUserInput, actorId: number) {
    const existing = await this.prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
      select: { id: true },
    });
    if (existing) {
      throw new AppError({
        code: ErrorCode.EMAIL_TAKEN,
        message: 'Email này đã được sử dụng.',
        status: 409,
      });
    }

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        role: input.role,
        phone: input.phone ?? null,
        status: 'invited',
      },
    });
    await this.sendInvitation(user.id, actorId);
    return this.toItem(user);
  }

  async resendInvitation(userId: number, actorId: number) {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId, deletedAt: null, role: { not: 'business' } },
    });
    if (user.status === 'disabled') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Tài khoản đã bị vô hiệu hóa.',
        status: 409,
      });
    }
    await this.sendInvitation(user.id, actorId);
    return { status: 'sent' as const, userId };
  }

  async disable(userId: number) {
    const user = await this.prisma.user.findFirstOrThrow({
      where: { id: userId, deletedAt: null, role: { not: 'business' } },
    });
    if (user.role === 'admin') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Không thể vô hiệu hóa tài khoản quản trị viên.',
        status: 409,
      });
    }
    await this.prisma.accountToken.updateMany({
      where: {
        userId,
        purpose: 'activation',
        consumedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    return this.prisma.user
      .update({
        where: { id: userId },
        data: { status: 'disabled' },
      })
      .then((updated) => this.toItem(updated));
  }

  private async sendInvitation(userId: number, actorId: number) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const token = await this.accountTokens.issueActivationToken(
      user.id,
      actorId,
      new Date(Date.now() + 72 * 60 * 60 * 1000),
    );
    const webOrigin =
      this.config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3001';
    const activationUrl = `${webOrigin}/kich-hoat?token=${token}`;
    await this.mailer.send({
      to: user.email,
      subject: 'Kích hoạt tài khoản Ecopark Hub',
      text: `Mở liên kết để kích hoạt tài khoản: ${activationUrl}`,
      html: `<p>Mở liên kết để kích hoạt tài khoản Ecopark Hub.</p><p><a href="${activationUrl}">Kích hoạt tài khoản</a></p>`,
    });
  }

  private toItem(user: {
    id: number;
    email: string;
    fullName: string;
    role: string;
    status: string;
    phone: string | null;
    onboardedAt: Date | null;
    lastLoginAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      phone: user.phone,
      zoneIds: [],
      invitedAt:
        user.status === 'invited' ? user.createdAt.toISOString() : null,
      onboardedAt: user.onboardedAt?.toISOString() ?? null,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      invitationExpired: false,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
