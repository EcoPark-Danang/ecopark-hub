import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@Injectable()
export class AuthRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  findLoginUser(where: Prisma.UserWhereInput) {
    return this.prisma.user.findFirst({
      where,
      include: {
        business: { select: { taxCode: true, zoneId: true } },
        officerAssignments: { select: { zoneId: true } },
      },
    });
  }

  updateLoginSuccess(userId: number) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
  }

  findActivationUser(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        fullName: true,
        role: true,
        status: true,
        business: { select: { name: true, taxCode: true } },
      },
    });
  }

  activateUser(
    transaction: Prisma.TransactionClient,
    userId: number,
    passwordHash: string,
  ) {
    return transaction.user.update({
      where: { id: userId, status: 'invited' },
      data: { passwordHash, status: 'active' },
      include: {
        business: { select: { taxCode: true, zoneId: true } },
        officerAssignments: { select: { zoneId: true } },
      },
    });
  }

  resetPassword(
    transaction: Prisma.TransactionClient,
    userId: number,
    passwordHash: string,
  ) {
    return transaction.user.update({
      where: { id: userId },
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
    });
  }

  revokeSessions(transaction: Prisma.TransactionClient, userId: number) {
    return transaction.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  findSession(refreshTokenHash: string) {
    return this.prisma.authSession.findUnique({
      where: { refreshTokenHash },
      include: {
        user: {
          include: {
            business: { select: { taxCode: true, zoneId: true } },
            officerAssignments: { select: { zoneId: true } },
          },
        },
        replacedBy: {
          select: { id: true, revokedAt: true, expiresAt: true },
        },
      },
    });
  }

  revokeUserSessions(userId: number) {
    return this.prisma.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  rotateSession(
    oldSessionId: number,
    userId: number,
    refreshTokenHash: string,
    expiresAt: Date,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const revoked = await transaction.authSession.updateMany({
        where: { id: oldSessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      if (revoked.count === 0) {
        return null;
      }

      const created = await transaction.authSession.create({
        data: { userId, refreshTokenHash, expiresAt },
      });

      await transaction.authSession.update({
        where: { id: oldSessionId },
        data: { replacedById: created.id },
      });

      return created;
    });
  }

  revokeByRefreshHash(refreshTokenHash: string) {
    return this.prisma.authSession.updateMany({
      where: { refreshTokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  findActiveUser(userId: number) {
    return this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        business: { select: { taxCode: true, zoneId: true } },
        officerAssignments: { select: { zoneId: true } },
      },
    });
  }

  createSession(userId: number, refreshTokenHash: string, expiresAt: Date) {
    return this.prisma.authSession.create({
      data: { userId, refreshTokenHash, expiresAt },
    });
  }

  recordFailedLogin(
    userId: number,
    failedLoginCount: number,
    lockedUntil: Date | null,
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { failedLoginCount, ...(lockedUntil ? { lockedUntil } : {}) },
    });
  }
}
