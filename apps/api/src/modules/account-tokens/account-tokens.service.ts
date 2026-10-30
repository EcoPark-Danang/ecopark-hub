import { createHash, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';

import type { Prisma } from '@generated/prisma/client.js';

import { AccountTokensRepository } from './account-tokens.repository.js';

export type TokenPreview = {
  valid: boolean;
  userId?: number;
  purpose?: 'activation' | 'password_reset';
};

@Injectable()
export class AccountTokensService {
  constructor(
    @Inject(AccountTokensRepository)
    private readonly repository: AccountTokensRepository,
  ) {}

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

    await this.repository.issue(
      userId,
      purpose,
      tokenHash,
      expiresAt,
      createdById,
    );

    return rawToken;
  }

  async preview(
    rawToken: string,
    purpose: 'activation' | 'password_reset',
  ): Promise<TokenPreview> {
    if (!rawToken || rawToken.length < 40) {
      return { valid: false };
    }

    const token = await this.repository.preview(
      this.hashToken(rawToken),
      purpose,
    );

    return token
      ? { valid: true, userId: token.userId, purpose: token.purpose }
      : { valid: false };
  }

  async consume(
    rawToken: string,
    purpose: 'activation' | 'password_reset',
  ): Promise<number | null> {
    return this.repository.consume(this.hashToken(rawToken), purpose);
  }

  async consumeWith<T>(
    rawToken: string,
    purpose: 'activation' | 'password_reset',
    callback: (
      transaction: Prisma.TransactionClient,
      userId: number,
    ) => Promise<T>,
  ): Promise<T | null> {
    return this.repository.consumeWith(
      this.hashToken(rawToken),
      purpose,
      callback,
    );
  }
}
