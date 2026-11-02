import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';
import { EmailDeliveryService } from '@infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '@infrastructure/mail/mail-template.service.js';
import { mailIdempotencyKey } from '@infrastructure/mail/mailer.js';
import { AccountTokensService } from '@modules/account-tokens/index.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { getInvitationExpiryHours } from '@shared/invitation/invitation.config.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';

import { UsersMapper } from './users.mapper.js';
import { UsersRepository } from './users.repository.js';

export type CreateUserInput = {
  email: string;
  fullName: string;
  role: 'admin' | 'officer' | 'viewer' | 'data_entry';
  phone?: string | undefined;
};

export type UpdateUserInput = {
  fullName: string;
  phone: string | null;
  role?: 'officer' | 'viewer' | 'data_entry' | undefined;
};

@Injectable()
export class UsersService {
  constructor(
    @Inject(UsersRepository) private readonly usersRepository: UsersRepository,
    @Inject(AccountTokensService)
    private readonly accountTokens: AccountTokensService,
    @Inject(EmailDeliveryService) private readonly mailer: EmailDeliveryService,
    @Inject(MailTemplateService)
    private readonly mailTemplates: MailTemplateService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
    @Inject(UsersMapper) private readonly usersMapper: UsersMapper,
  ) {}

  async findAll(params?: {
    search?: string;
    status?: string;
    role?: string;
    page?: number;
    limit?: number;
  }) {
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

    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const skip = (page - 1) * limit;
    const [users, total, invited, active, disabled] = await Promise.all([
      this.usersRepository.findPage(where, skip, limit),
      this.usersRepository.count(where),
      this.usersRepository.count({ ...where, status: 'invited' }),
      this.usersRepository.count({ ...where, status: 'active' }),
      this.usersRepository.count({ ...where, status: 'disabled' }),
    ]);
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
      total,
      stats: {
        total,
        invited,
        active,
        disabled,
      },
      pagination: buildOffsetPaginationMeta(total, { page, limit }),
    };
  }

  async create(input: CreateUserInput, actorId: number) {
    const existing = await this.usersRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError({
        code: ErrorCode.EMAIL_TAKEN,
        message: 'Email này đã được sử dụng.',
        status: 409,
      });
    }

    const user = await this.usersRepository.createWithAudit(
      {
        email: input.email,
        fullName: input.fullName,
        role: input.role,
        phone: input.phone ?? null,
        status: 'invited',
      },
      {
        actorId,
        action: 'user.created',
        entityType: 'user',
        metadata: { role: input.role },
      },
    );
    await this.sendInvitation(user.id, actorId);
    await this.audit.record({
      actorId,
      action: 'user.invitation_sent',
      entityType: 'user',
      entityId: user.id,
    });
    return this.usersMapper.toItem(user);
  }

  async update(userId: number, input: UpdateUserInput, actorId: number) {
    const user = await this.usersRepository.findManagedUser(userId);
    const requestedRole = input.role as string | undefined;
    if (requestedRole === 'admin') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Không thể nâng tài khoản lên quản trị viên từ màn hình này.',
        status: 409,
      });
    }
    if (user.role === 'admin' && requestedRole !== undefined) {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Không thể thay đổi vai trò của tài khoản quản trị viên.',
        status: 409,
      });
    }

    const changedFields = [
      ...(user.fullName !== input.fullName ? ['fullName'] : []),
      ...(user.phone !== input.phone ? ['phone'] : []),
      ...(input.role !== undefined && user.role !== input.role ? ['role'] : []),
    ];
    const nextRole = input.role ?? user.role;
    const updated = await this.usersRepository.updateWithAudit(
      userId,
      {
        fullName: input.fullName,
        phone: input.phone,
        role: nextRole,
      },
      {
        actorId,
        action: 'user.updated',
        entityType: 'user',
        metadata: {
          changedFields,
          ...(user.role !== nextRole
            ? { roleFrom: user.role, roleTo: nextRole }
            : {}),
        },
      },
    );
    return this.usersMapper.toItem(updated);
  }

  async resendInvitation(userId: number, actorId: number) {
    const user = await this.usersRepository.findManagedUser(userId);
    if (user.status === 'disabled') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Tài khoản đã bị vô hiệu hóa.',
        status: 409,
      });
    }
    await this.sendInvitation(user.id, actorId);
    await this.audit.record({
      actorId,
      action: 'user.invitation_sent',
      entityType: 'user',
      entityId: user.id,
    });
    return { status: 'sent' as const, userId };
  }

  async disable(userId: number, actorId: number) {
    const user = await this.usersRepository.findManagedUser(userId);
    if (user.role === 'admin') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Không thể vô hiệu hóa tài khoản quản trị viên.',
        status: 409,
      });
    }
    const updated = await this.usersRepository.disableWithAudit(userId, {
      actorId,
      action: 'user.disabled',
      entityType: 'user',
    });
    return this.usersMapper.toItem(updated);
  }

  async enable(userId: number, actorId: number) {
    const user = await this.usersRepository.findManagedUser(userId);
    if (user.status !== 'disabled') {
      throw new AppError({
        code: ErrorCode.CONFLICT,
        message: 'Tài khoản chưa bị vô hiệu hóa.',
        status: 409,
      });
    }

    const status = user.passwordHash ? 'active' : 'invited';
    const updated = await this.usersRepository.enableWithAudit(userId, status, {
      actorId,
      action: 'user.enabled',
      entityType: 'user',
      metadata: { restoredStatus: status },
    });

    if (status === 'invited') {
      await this.sendInvitation(updated.id, actorId);
      await this.audit.record({
        actorId,
        action: 'user.invitation_sent',
        entityType: 'user',
        entityId: updated.id,
      });
    }

    return this.usersMapper.toItem(updated);
  }

  private async sendInvitation(userId: number, actorId: number) {
    const user = await this.usersRepository.findById(userId);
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
      name: user.fullName,
      activationUrl,
      expiresInHours,
    });
    await this.mailer.send({
      to: user.email,
      idempotencyKey: mailIdempotencyKey('activation', activationUrl),
      subject: 'Kích hoạt tài khoản Ecopark Hub',
      text: template.text,
      html: template.html,
    });
  }
}
