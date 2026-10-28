import { describe, expect, it, vi } from 'vitest';

import { AccountTokensService } from './account-tokens.service.js';

describe('AccountTokensService', () => {
  it('creates a URL-safe raw token and a SHA-256 hash', () => {
    const service = new AccountTokensService({} as never);
    const issued = service.createRawToken();

    expect(issued.rawToken).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(issued.rawToken.length).toBeGreaterThanOrEqual(43);
    expect(issued.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(service.hashToken(issued.rawToken)).toBe(issued.tokenHash);
  });

  it('returns only a safe invalid result when a token cannot be found', async () => {
    const service = new AccountTokensService({
      accountToken: { findFirst: vi.fn().mockResolvedValue(null) },
    } as never);

    await expect(
      service.preview('unknown-token', 'activation'),
    ).resolves.toEqual({
      valid: false,
    });
  });

  it('consumes a token only when the conditional update changes one row', async () => {
    const service = new AccountTokensService({
      accountToken: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue({ userId: 4 }),
      },
      $transaction: vi.fn(
        async (callback: (transaction: unknown) => Promise<number | null>) =>
          callback({
            accountToken: {
              updateMany: vi.fn().mockResolvedValue({ count: 1 }),
              findUnique: vi.fn().mockResolvedValue({ userId: 4 }),
            },
          }),
      ),
    } as never);

    await expect(service.consume('a'.repeat(43), 'activation')).resolves.toBe(
      4,
    );
  });

  it('does not reveal or consume a replayed token', async () => {
    const service = new AccountTokensService({
      accountToken: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      $transaction: vi.fn(
        async (callback: (transaction: unknown) => Promise<number | null>) =>
          callback({
            accountToken: {
              updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            },
          }),
      ),
    } as never);

    await expect(
      service.consume('a'.repeat(43), 'activation'),
    ).resolves.toBeNull();
  });

  it('persists password-reset tokens with the password_reset purpose', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 0 });
    const create = vi.fn().mockResolvedValue({ id: 1 });
    const service = new AccountTokensService({
      $transaction: vi.fn(
        async (callback: (transaction: unknown) => Promise<unknown>) =>
          callback({ accountToken: { updateMany, create } }),
      ),
    } as never);

    await service.issuePasswordResetToken(
      4,
      new Date('2026-10-28T10:00:00.000Z'),
    );

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 4,
        purpose: 'password_reset',
      }),
    });
  });
});
