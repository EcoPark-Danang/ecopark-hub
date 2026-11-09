import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

@Injectable()
export class AccountTokensRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async issue(
    userId: number,
    purpose: 'activation' | 'password_reset',
    tokenHash: string,
    expiresAt: Date,
    createdById: number | null,
  ): Promise<void> {
    await this.prisma.$transaction((transaction) =>
      this.issueInTransaction(
        transaction,
        userId,
        purpose,
        tokenHash,
        expiresAt,
        createdById,
      ),
    );
  }

  async issueInTransaction(
    transaction: Prisma.TransactionClient,
    userId: number,
    purpose: 'activation' | 'password_reset',
    tokenHash: string,
    expiresAt: Date,
    createdById: number | null,
  ): Promise<void> {
    await transaction.accountToken.updateMany({
      where: { userId, purpose, consumedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await transaction.accountToken.create({
      data: {
        userId,
        purpose,
        tokenHash,
        expiresAt,
        ...(createdById === null ? {} : { createdById }),
      },
    });
  }

  preview(tokenHash: string, purpose: 'activation' | 'password_reset') {
    return this.prisma.accountToken.findFirst({
      where: {
        tokenHash,
        purpose,
        consumedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { userId: true, purpose: true },
    });
  }

  consume(
    tokenHash: string,
    purpose: 'activation' | 'password_reset',
  ): Promise<number | null> {
    return this.prisma.$transaction(async (transaction) => {
      const result = await transaction.accountToken.updateMany({
        where: {
          tokenHash,
          purpose,
          consumedAt: null,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { consumedAt: new Date() },
      });
      if (result.count !== 1) return null;
      const token = await transaction.accountToken.findUnique({
        where: { tokenHash },
        select: { userId: true },
      });
      return token?.userId ?? null;
    });
  }

  consumeWith<T>(
    tokenHash: string,
    purpose: 'activation' | 'password_reset',
    callback: (
      transaction: Prisma.TransactionClient,
      userId: number,
    ) => Promise<T>,
  ): Promise<T | null> {
    return this.prisma.$transaction(async (transaction) => {
      const result = await transaction.accountToken.updateMany({
        where: {
          tokenHash,
          purpose,
          consumedAt: null,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { consumedAt: new Date() },
      });
      if (result.count !== 1) return null;
      const token = await transaction.accountToken.findUnique({
        where: { tokenHash },
        select: { userId: true },
      });
      return token ? callback(transaction, token.userId) : null;
    });
  }
}
