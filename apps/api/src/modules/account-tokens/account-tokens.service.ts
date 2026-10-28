import { createHash, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

export type TokenPreview = {
  valid: boolean;
  userId?: number;
  purpose?: 'activation' | 'password_reset';
};

@Injectable()
export class AccountTokensService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  createRawToken(): { rawToken: string; tokenHash: string } {
    const rawToken = randomBytes(32).toString('base64url');
    return { rawToken, tokenHash: this.hashToken(rawToken) };
  }

  hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  async issueActivationToken(
    userId: number,
    createdById: number,
    expiresAt: Date,
  ): Promise<string> {
    return this.issueToken(userId, 'activation', createdById, expiresAt);
  }

  async issuePasswordResetToken(
    userId: number,
    expiresAt: Date,
  ): Promise<string> {
    return this.issueToken(userId, 'password_reset', null, expiresAt);
  }

  private async issueToken(
    userId: number,
    purpose: 'activation' | 'password_reset',
    createdById: number | null,
    expiresAt: Date,
  ): Promise<string> {
    const { rawToken, tokenHash } = this.createRawToken();

    await this.prisma.$transaction(async (transaction) => {
      await transaction.accountToken.updateMany({
        where: {
          userId,
          purpose,
          consumedAt: null,
          revokedAt: null,
        },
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
    });

    return rawToken;
  }

  async preview(
    rawToken: string,
    purpose: 'activation' | 'password_reset',
  ): Promise<TokenPreview> {
    if (!rawToken || rawToken.length < 40) {
      return { valid: false };
    }

    const token = await this.prisma.accountToken.findFirst({
      where: {
        tokenHash: this.hashToken(rawToken),
        purpose,
        consumedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { userId: true, purpose: true },
    });

    return token
      ? { valid: true, userId: token.userId, purpose: token.purpose }
      : { valid: false };
  }

  async consume(
    rawToken: string,
    purpose: 'activation' | 'password_reset',
  ): Promise<number | null> {
    const tokenHash = this.hashToken(rawToken);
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

      if (result.count !== 1) {
        return null;
      }

      const token = await transaction.accountToken.findUnique({
        where: { tokenHash },
        select: { userId: true },
      });

      return token?.userId ?? null;
    });
  }

  async consumeWith<T>(
    rawToken: string,
    purpose: 'activation' | 'password_reset',
    callback: (
      transaction: Prisma.TransactionClient,
      userId: number,
    ) => Promise<T>,
  ): Promise<T | null> {
    const tokenHash = this.hashToken(rawToken);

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

      if (result.count !== 1) {
        return null;
      }

      const token = await transaction.accountToken.findUnique({
        where: { tokenHash },
        select: { userId: true },
      });

      return token ? callback(transaction, token.userId) : null;
    });
  }
}
