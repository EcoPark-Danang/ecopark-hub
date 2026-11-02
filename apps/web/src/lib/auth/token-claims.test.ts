import { describe, expect, it } from 'vitest';

import { isAccessTokenExpired, readAccessTokenClaims } from './token-claims';

function createToken(payload: unknown): string {
  const encoded = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `header.${encoded}.signature`;
}

describe('readAccessTokenClaims', () => {
  it('reads role, onboarding state, and expiry from the payload', () => {
    expect(
      readAccessTokenClaims(
        createToken({
          exp: 1_800_000_000,
          role: 'admin',
          onboardingRequired: false,
        }),
      ),
    ).toEqual({
      role: 'admin',
      onboardingRequired: false,
      expiresAt: 1_800_000_000,
    });
  });

  it('defaults onboardingRequired to false when missing', () => {
    expect(
      readAccessTokenClaims(
        createToken({ exp: 1_800_000_000, role: 'business' }),
      ),
    ).toMatchObject({ onboardingRequired: false });
  });

  it('rejects malformed tokens', () => {
    expect(readAccessTokenClaims('not-a-jwt')).toBeNull();
    expect(readAccessTokenClaims('header.invalid.signature')).toBeNull();
    expect(readAccessTokenClaims('header.e30.signature')).toBeNull();
  });

  it('rejects unknown roles and invalid expiry values', () => {
    expect(
      readAccessTokenClaims(
        createToken({ exp: 1_800_000_000, role: 'superadmin' }),
      ),
    ).toBeNull();
    expect(
      readAccessTokenClaims(createToken({ exp: null, role: 'admin' })),
    ).toBeNull();
  });

  it('rejects an invalid onboarding claim instead of coercing it', () => {
    expect(
      readAccessTokenClaims(
        createToken({
          exp: 1_800_000_000,
          role: 'business',
          onboardingRequired: 'true',
        }),
      ),
    ).toBeNull();
  });
});

describe('isAccessTokenExpired', () => {
  const claims = {
    role: 'admin' as const,
    onboardingRequired: false,
    expiresAt: 1_800_000_000,
  };

  it('treats tokens expiring in the future as valid', () => {
    expect(isAccessTokenExpired(claims, 1_799_999_999_000)).toBe(false);
  });

  it('treats tokens at or past expiry as expired', () => {
    expect(isAccessTokenExpired(claims, 1_800_000_000_000)).toBe(true);
  });
});
