import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import {
  type AuditEventInput,
  AuditLogService,
} from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@Injectable()
export class UsersRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
  ) {}

  findPage(where: Prisma.UserWhereInput, skip: number, take: number) {
    return this.prisma.user.findMany({
      where,
      skip,
      take,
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
  }

  count(where: Prisma.UserWhereInput) {
    return this.prisma.user.count({ where });
  }

  findByEmail(email: string) {
    return this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true },
    });
  }

  createWithAudit(
    data: Prisma.UserUncheckedCreateInput,
    event: AuditEventInput,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.create({ data });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: user.id,
      });
      return user;
    });
  }

  findManagedUser(id: number) {
    return this.prisma.user.findFirstOrThrow({
      where: { id, deletedAt: null, role: { not: 'business' } },
    });
  }

  updateWithAudit(
    id: number,
    data: Prisma.UserUpdateInput,
    event: AuditEventInput,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id },
        data,
      });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: user.id,
      });
      return user;
    });
  }

  findById(id: number) {
    return this.prisma.user.findUniqueOrThrow({ where: { id } });
  }

  revokeActivationTokens(userId: number) {
    return this.prisma.accountToken.updateMany({
      where: {
        userId,
        purpose: 'activation',
        consumedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  disableWithAudit(id: number, event: AuditEventInput) {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.accountToken.updateMany({
        where: {
          userId: id,
          purpose: 'activation',
          consumedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
      const user = await transaction.user.update({
        where: { id },
        data: { status: 'disabled' },
      });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: user.id,
      });
      return user;
    });
  }

  enableWithAudit(
    id: number,
    status: 'invited' | 'active',
    event: AuditEventInput,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id },
        data: { status },
      });
      await this.audit.recordInTransaction(transaction, {
        ...event,
        entityId: user.id,
      });
      return user;
    });
  }
}
