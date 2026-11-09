import { describe, expect, it, vi } from 'vitest';

import { AccountTokensRepository } from './account-tokens.repository.js';

describe('AccountTokensRepository', () => {
  it('persists token replacement inside the caller transaction', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const create = vi.fn().mockResolvedValue({ id: 12 });
    const repository = new AccountTokensRepository({} as never);
    const transaction = {
      accountToken: { updateMany, create },
    } as never;
    const expiresAt = new Date('2026-11-10T00:00:00.000Z');

    await repository.issueInTransaction(
      transaction,
      7,
      'activation',
      'a'.repeat(64),
      expiresAt,
      1,
    );

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        userId: 7,
        purpose: 'activation',
        consumedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
    expect(create).toHaveBeenCalledWith({
      data: {
        userId: 7,
        purpose: 'activation',
        tokenHash: 'a'.repeat(64),
        expiresAt,
        createdById: 1,
      },
    });
  });
});
