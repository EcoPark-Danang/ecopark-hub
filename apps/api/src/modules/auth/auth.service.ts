import { createHash, createHmac, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import type { Prisma } from '@generated/prisma/client.js';
import { EmailDeliveryService } from '@infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '@infrastructure/mail/mail-template.service.js';
import { mailIdempotencyKey } from '@infrastructure/mail/mailer.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

import { AuthMapper } from './auth.mapper.js';
import { AuthRepository } from './auth.repository.js';
import { PasswordService } from './password.service.js';

const MAX_FAILED_LOGIN_ATTEMPTS = 5;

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

type RotatedSessionRecord = {
  id: number;
  userId: number;
  user: UserRecord;
  revokedAt: Date | null;
  replacedById: number | null;
  replacedBy: { id: number; revokedAt: Date | null; expiresAt: Date } | null;
};

const REFRESH_REUSE_GRACE_MS = 30_000;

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
    @Inject(AuthRepository) private readonly repository: AuthRepository,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(AccountTokensService)
    private readonly accountTokens: AccountTokensService,
    @Inject(EmailDeliveryService) private readonly mailer: EmailDeliveryService,
    @Inject(MailTemplateService)
    private readonly mailTemplates: MailTemplateService,
    @Inject(AuthMapper) private readonly mapper: AuthMapper,
  ) {}

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.findLoginUser(input);

    if (!user || user.status !== 'active') {
      throw this.invalidCredentials();
    }

    if (user.lockedUntil && this.isLocked(user.lockedUntil)) {
      throw this.accountLocked(user.lockedUntil);
    }

    if (
      !user.passwordHash ||
      !(await this.passwords.verify(user.passwordHash, input.password))
    ) {
      const lockedUntil = await this.recordFailedLogin(user);

      if (lockedUntil) {
        throw this.accountLocked(lockedUntil);
      }

      throw this.invalidCredentials();
    }

    await this.repository.updateLoginSuccess(user.id);

    return this.createSession(user);
  }

  async previewActivation(token: string): Promise<
    | {
        status: 'invalid';
      }
    | {
        status: 'valid';
        accountType: 'business' | 'staff';
        maskedEmail: string;
        recipient:
          | { kind: 'business'; name: string; taxCode: string }
          | { kind: 'staff'; name: string };
      }
  > {
    const preview = await this.accountTokens.preview(token, 'activation');

    if (!preview.valid || !preview.userId) {
      return { status: 'invalid' };
    }

    const user = await this.repository.findActivationUser(preview.userId);

    if (!user || user.status !== 'invited') {
      return { status: 'invalid' };
    }

    if (user.role === 'business') {
      if (
        !user.business ||
        user.business.name.trim().length === 0 ||
        !/^\d{10}(-\d{3})?$/.test(user.business.taxCode)
      ) {
        return { status: 'invalid' };
      }

      return {
        status: 'valid',
        accountType: 'business',
        maskedEmail: maskEmail(user.email),
        recipient: {
          kind: 'business',
          name: user.business.name,
          taxCode: user.business.taxCode,
        },
      };
    }

    return {
      status: 'valid',
      accountType: 'staff',
      maskedEmail: maskEmail(user.email),
      recipient: { kind: 'staff', name: user.fullName },
    };
  }

  async activate(token: string, password: string): Promise<AuthResult> {
    const passwordHash = await this.passwords.hash(password);
    const user = await this.accountTokens.consumeWith(
      token,
      'activation',
      (transaction, userId) =>
        this.repository.activateUser(transaction, userId, passwordHash),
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
        await this.repository.resetPassword(transaction, userId, passwordHash);
        await this.repository.revokeSessions(transaction, userId);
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
    const template = this.mailTemplates.renderPasswordReset({
      name: user.fullName,
      resetUrl,
      expiresInMinutes: 60,
    });
    await this.mailer.send({
      to: user.email,
      idempotencyKey: mailIdempotencyKey('password-reset', resetUrl),
      subject: 'Đặt lại mật khẩu Ecopark Hub',
      text: template.text,
      html: template.html,
    });
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const session = await this.repository.findSession(refreshTokenHash);
    if (!session || session.expiresAt <= new Date()) {
      throw this.invalidSession();
    }

    if (session.revokedAt) {
      if (this.isRecentRotation(session) && session.replacedBy) {
        return this.reuseRotatedSession(session, refreshToken);
      }

      await this.repository.revokeUserSessions(session.userId);
      throw this.invalidSession();
    }

    const rotated = await this.rotateSession(
      session.user as UserRecord,
      session.id,
      refreshToken,
    );

    if (rotated) {
      return rotated;
    }

    const racedSession = await this.repository.findSession(refreshTokenHash);
    if (
      racedSession &&
      this.isRecentRotation(racedSession) &&
      racedSession.replacedBy
    ) {
      return this.reuseRotatedSession(racedSession, refreshToken);
    }

    throw this.invalidSession();
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    await this.repository.revokeByRefreshHash(refreshTokenHash);
  }

  async me(userId: number): Promise<AuthenticatedUser> {
    const user = (await this.repository.findActiveUser(
      userId,
    )) as UserRecord | null;
    if (!user || user.status !== 'active') {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        message: ERROR_CATALOG.UNAUTHORIZED.message,
        status: 401,
      });
    }
    return this.mapper.toAuthenticatedUser(user);
  }

  private isRecentRotation(session: {
    revokedAt: Date | null;
    replacedById: number | null;
  }): boolean {
    if (!session.revokedAt || session.replacedById === null) {
      return false;
    }

    return Date.now() - session.revokedAt.getTime() <= REFRESH_REUSE_GRACE_MS;
  }

  private refreshTokenDetails(): {
    refreshToken: string;
    refreshTokenHash: string;
    expiresAt: Date;
  } {
    const refreshToken = randomBytes(32).toString('base64url');
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const refreshLifetimeSeconds = Number(
      this.config.getOrThrow<string>('AUTH_REFRESH_TTL_SECONDS'),
    );

    return {
      refreshToken,
      refreshTokenHash,
      expiresAt: new Date(Date.now() + refreshLifetimeSeconds * 1000),
    };
  }

  private rotatedRefreshToken(refreshToken: string, sessionId: number): string {
    return createHmac(
      'sha256',
      this.config.getOrThrow<string>('AUTH_REFRESH_SECRET'),
    )
      .update(`${sessionId}:${refreshToken}`)
      .digest('base64url');
  }

  private async issueAccessToken(
    user: UserRecord,
    sessionId: number,
  ): Promise<{ accessToken: string; user: AuthenticatedUser }> {
    const safeUser = this.mapper.toAuthenticatedUser(user);
    const accessToken = await this.jwt.signAsync({
      sub: safeUser.id,
      sid: sessionId,
      role: safeUser.role,
      status: safeUser.status,
      businessId: safeUser.businessId,
      onboardingRequired: safeUser.onboardingRequired,
    });

    return { accessToken, user: safeUser };
  }

  private async createSession(user: UserRecord): Promise<AuthResult> {
    const { refreshToken, refreshTokenHash, expiresAt } =
      this.refreshTokenDetails();
    const session = await this.repository.createSession(
      user.id,
      refreshTokenHash,
      expiresAt,
    );
    const issued = await this.issueAccessToken(user, session.id);

    return { ...issued, refreshToken };
  }

  private async rotateSession(
    user: UserRecord,
    oldSessionId: number,
    oldRefreshToken: string,
  ): Promise<AuthResult | null> {
    const refreshToken = this.rotatedRefreshToken(
      oldRefreshToken,
      oldSessionId,
    );
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const { expiresAt } = this.refreshTokenDetails();
    const session = await this.repository.rotateSession(
      oldSessionId,
      user.id,
      refreshTokenHash,
      expiresAt,
    );

    if (!session) {
      return null;
    }

    const issued = await this.issueAccessToken(user, session.id);

    return { ...issued, refreshToken };
  }

  private async reuseRotatedSession(
    session: RotatedSessionRecord,
    oldRefreshToken: string,
  ): Promise<AuthResult> {
    if (!session.replacedBy) {
      await this.repository.revokeUserSessions(session.userId);
      throw this.invalidSession();
    }

    if (
      session.replacedBy.revokedAt ||
      session.replacedBy.expiresAt <= new Date()
    ) {
      await this.repository.revokeUserSessions(session.userId);
      throw this.invalidSession();
    }

    const refreshToken = this.rotatedRefreshToken(oldRefreshToken, session.id);
    const issued = await this.issueAccessToken(
      session.user as UserRecord,
      session.replacedBy.id,
    );

    return { ...issued, refreshToken };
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

    return this.repository.findLoginUser(where) as Promise<UserRecord | null>;
  }

  private async recordFailedLogin(user: UserRecord): Promise<Date | null> {
    const failedLoginCount = user.failedLoginCount + 1;
    const lockedUntil =
      failedLoginCount >= MAX_FAILED_LOGIN_ATTEMPTS
        ? this.lockoutUntil()
        : null;

    await this.repository.recordFailedLogin(
      user.id,
      failedLoginCount,
      lockedUntil,
    );

    return lockedUntil;
  }

  private lockoutUntil(): Date {
    const lockoutMinutes = Number(
      this.config.getOrThrow<string>('AUTH_LOCKOUT_MINUTES'),
    );

    return new Date(Date.now() + lockoutMinutes * 60 * 1000);
  }

  private isLocked(lockedUntil: Date | null): boolean {
    return lockedUntil !== null && lockedUntil.getTime() > Date.now();
  }

  private invalidCredentials(): AppError {
    return new AppError({
      code: ErrorCode.INVALID_CREDENTIALS,
      message: ERROR_CATALOG.INVALID_CREDENTIALS.message,
      status: 401,
    });
  }

  private invalidSession(): AppError {
    return new AppError({
      code: ErrorCode.UNAUTHORIZED,
      message: ERROR_CATALOG.UNAUTHORIZED.message,
      status: 401,
    });
  }

  private accountLocked(lockedUntil: Date): AppError {
    return new AppError({
      code: ErrorCode.ACCOUNT_LOCKED,
      message: ERROR_CATALOG.ACCOUNT_LOCKED.message,
      status: 423,
      details: {
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((lockedUntil.getTime() - Date.now()) / 1000),
        ),
      },
    });
  }
}
