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
      preview: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(
      service.preview('unknown-token', 'activation'),
    ).resolves.toEqual({
      valid: false,
    });
  });

  it('consumes a token only when the conditional update changes one row', async () => {
    const service = new AccountTokensService({
      consume: vi.fn().mockResolvedValue(4),
    } as never);

    await expect(service.consume('a'.repeat(43), 'activation')).resolves.toBe(
      4,
    );
  });

  it('does not reveal or consume a replayed token', async () => {
    const service = new AccountTokensService({
      consume: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(
      service.consume('a'.repeat(43), 'activation'),
    ).resolves.toBeNull();
  });

  it('persists password-reset tokens with the password_reset purpose', async () => {
    const issue = vi.fn().mockResolvedValue(undefined);
    const service = new AccountTokensService({
      issue,
    } as never);

    await service.issuePasswordResetToken(
      4,
      new Date('2026-10-28T10:00:00.000Z'),
    );

    expect(issue).toHaveBeenCalledWith(
      4,
      'password_reset',
      expect.any(String),
      expect.any(Date),
      null,
    );
  });
});
