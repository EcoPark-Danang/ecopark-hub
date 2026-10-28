import { createHash, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import type { Prisma } from '@generated/prisma/client.js';
import { Mailer } from '@infrastructure/mail/mailer.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

import { PasswordService } from './password.service.js';

export type LoginInput =
  | { type: 'business'; taxCode: string; password: string }
  | { type: 'staff'; email: string; password: string };

type AuthenticatedUser = {
  id: number;
  email: string;
  fullName: string;
  role: string;
  status: string;
  businessId: number | null;
  onboardedAt: Date | null;
  zoneIds: number[];
  onboardingRequired: boolean;
};

export type AuthResult = {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
};

export type AuthenticatedRequestUser = Pick<
  AuthenticatedUser,
  'id' | 'role'
> & {
  status: string;
};

type UserRecord = {
  id: number;
  email: string;
  passwordHash: string | null;
  fullName: string;
  role: string;
  status: string;
  businessId: number | null;
  onboardedAt: Date | null;
  failedLoginCount: number;
  lockedUntil: Date | null;
  business?: { taxCode: string; zoneId: number } | null;
  officerAssignments?: Array<{ zoneId: number }>;
};

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) {
    return '***';
  }

  return `${local.slice(0, 1)}***@${domain}`;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(AccountTokensService)
    private readonly accountTokens: AccountTokensService,
    @Inject(Mailer) private readonly mailer: Mailer,
  ) {}

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.findLoginUser(input);

    if (!user || user.status !== 'active' || this.isLocked(user.lockedUntil)) {
      throw this.invalidCredentials();
    }

    if (
      !user.passwordHash ||
      !(await this.passwords.verify(user.passwordHash, input.password))
    ) {
      await this.recordFailedLogin(user);
      throw this.invalidCredentials();
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });

    return this.createSession(user);
  }

  async previewActivation(token: string): Promise<{
    status: 'valid' | 'invalid';
    accountType?: 'business' | 'staff';
    maskedEmail?: string;
  }> {
    const preview = await this.accountTokens.preview(token, 'activation');

    if (!preview.valid || !preview.userId) {
      return { status: 'invalid' };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: preview.userId },
      select: { email: true, role: true, status: true },
    });

    if (!user || user.status !== 'invited') {
      return { status: 'invalid' };
    }

    return {
      status: 'valid',
      accountType: user.role === 'business' ? 'business' : 'staff',
      maskedEmail: maskEmail(user.email),
    };
  }

  async activate(token: string, password: string): Promise<AuthResult> {
    const passwordHash = await this.passwords.hash(password);
    const user = await this.accountTokens.consumeWith(
      token,
      'activation',
      async (transaction, userId) =>
        transaction.user.update({
          where: { id: userId, status: 'invited' },
          data: { passwordHash, status: 'active' },
          include: {
            business: { select: { taxCode: true, zoneId: true } },
            officerAssignments: { select: { zoneId: true } },
          },
        }),
    );

    if (!user) {
      throw new AppError({
        code: ErrorCode.TOKEN_INVALID,
        message: 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.',
        status: 400,
      });
    }

    return this.createSession(user as UserRecord);
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const passwordHash = await this.passwords.hash(password);
    const result = await this.accountTokens.consumeWith(
      token,
      'password_reset',
      async (transaction, userId) => {
        await transaction.user.update({
          where: { id: userId },
          data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
        });
        await transaction.authSession.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return true;
      },
    );

    if (!result) {
      throw new AppError({
        code: ErrorCode.TOKEN_INVALID,
        message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
        status: 400,
      });
    }
  }

  async previewPasswordReset(token: string) {
    const preview = await this.accountTokens.preview(token, 'password_reset');
    return { status: preview.valid ? 'valid' : 'invalid' } as const;
  }

  async requestPasswordReset(
    input:
      { type: 'business'; taxCode: string } | { type: 'staff'; email: string },
  ): Promise<void> {
    const user = await this.findLoginUser({ ...input, password: '' });
    if (!user || user.status !== 'active') {
      return;
    }
    const token = await this.accountTokens.issuePasswordResetToken(
      user.id,
      new Date(Date.now() + 60 * 60 * 1000),
    );
    const webOrigin =
      this.config.get<string>('WEB_ORIGIN') ?? 'http://localhost:3001';
    const resetUrl = `${webOrigin}/dat-lai-mat-khau?token=${token}`;
    await this.mailer.send({
      to: user.email,
      subject: 'Đặt lại mật khẩu Ecopark Hub',
      text: `Mở liên kết để đặt lại mật khẩu: ${resetUrl}`,
      html: `<p>Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu Ecopark Hub.</p><p><a href="${resetUrl}">Đặt lại mật khẩu</a></p><p>Liên kết có hiệu lực trong 60 phút.</p>`,
    });
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const session = await this.prisma.authSession.findUnique({
      where: { refreshTokenHash },
      include: {
        user: {
          include: {
            business: { select: { taxCode: true, zoneId: true } },
            officerAssignments: { select: { zoneId: true } },
          },
        },
      },
    });
    if (!session || session.expiresAt <= new Date()) {
      throw this.invalidCredentials();
    }
    if (session.revokedAt) {
      await this.prisma.authSession.updateMany({
        where: { userId: session.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw this.invalidCredentials();
    }
    await this.prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return this.createSession(session.user as UserRecord);
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    await this.prisma.authSession.updateMany({
      where: { refreshTokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: number): Promise<AuthenticatedUser> {
    const user = (await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        business: { select: { taxCode: true, zoneId: true } },
        officerAssignments: { select: { zoneId: true } },
      },
    })) as UserRecord | null;
    if (!user || user.status !== 'active') {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        message: 'Phiên đăng nhập không còn hợp lệ.',
        status: 401,
      });
    }
    return this.toAuthenticatedUser(user);
  }

  private async createSession(user: UserRecord): Promise<AuthResult> {
    const refreshToken = randomBytes(32).toString('base64url');
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const refreshLifetimeSeconds = Number(
      this.config.getOrThrow<string>('AUTH_REFRESH_TTL_SECONDS'),
    );
    const expiresAt = new Date(Date.now() + refreshLifetimeSeconds * 1000);

    await this.prisma.authSession.create({
      data: { userId: user.id, refreshTokenHash, expiresAt },
    });

    const safeUser = this.toAuthenticatedUser(user);
    const accessToken = await this.jwt.signAsync({
      sub: safeUser.id,
      role: safeUser.role,
      status: safeUser.status,
      businessId: safeUser.businessId,
      onboardingRequired: safeUser.onboardingRequired,
    });

    return { accessToken, refreshToken, user: safeUser };
  }

  private async findLoginUser(input: LoginInput): Promise<UserRecord | null> {
    const where: Prisma.UserWhereInput =
      input.type === 'business'
        ? {
            role: 'business',
            deletedAt: null,
            business: { is: { taxCode: input.taxCode, deletedAt: null } },
          }
        : {
            role: { not: 'business' },
            email: input.email.toLowerCase(),
            deletedAt: null,
          };

    return this.prisma.user.findFirst({
      where,
      include: {
        business: { select: { taxCode: true, zoneId: true } },
        officerAssignments: { select: { zoneId: true } },
      },
    }) as Promise<UserRecord | null>;
  }

  private async recordFailedLogin(user: UserRecord): Promise<void> {
    const failedLoginCount = user.failedLoginCount + 1;
    const lockoutMinutes = Number(
      this.config.getOrThrow<string>('AUTH_LOCKOUT_MINUTES'),
    );

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount,
        ...(failedLoginCount >= 5
          ? {
              lockedUntil: new Date(Date.now() + lockoutMinutes * 60 * 1000),
            }
          : {}),
      },
    });
  }

  private toAuthenticatedUser(user: UserRecord): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      businessId: user.businessId,
      onboardedAt: user.onboardedAt,
      zoneIds:
        user.role === 'business' && user.business
          ? [user.business.zoneId]
          : (user.officerAssignments?.map(({ zoneId }) => zoneId) ?? []),
      onboardingRequired: user.role === 'business' && !user.onboardedAt,
    };
  }

  private isLocked(lockedUntil: Date | null): boolean {
    return lockedUntil !== null && lockedUntil.getTime() > Date.now();
  }

  private invalidCredentials(): AppError {
    return new AppError({
      code: ErrorCode.INVALID_CREDENTIALS,
      message: 'Email, mã số thuế hoặc mật khẩu không đúng.',
      status: 401,
    });
  }
}
