import type { Role } from '@/types/role';
import { isRole } from '@/types/role';

export type AccessTokenClaims = {
  role: Role;
  onboardingRequired: boolean;
  expiresAt: number;
};

type JwtPayload = {
  exp?: unknown;
  role?: unknown;
  onboardingRequired?: unknown;
};

function decodeBase64Url(value: string): string | null {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    return atob(padded);
  } catch {
    return null;
  }
}

export function readAccessTokenClaims(
  accessToken: string,
): AccessTokenClaims | null {
  const [, payload] = accessToken.split('.');

  if (!payload) {
    return null;
  }

  const decoded = decodeBase64Url(payload);

  if (!decoded) {
    return null;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(decoded);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return null;
  }

  const { exp, role, onboardingRequired } = parsed as JwtPayload;

  if (
    typeof exp !== 'number' ||
    !Number.isFinite(exp) ||
    !isRole(role) ||
    (onboardingRequired !== undefined &&
      typeof onboardingRequired !== 'boolean')
  ) {
    return null;
  }

  return {
    role,
    onboardingRequired: onboardingRequired === true,
    expiresAt: exp,
  };
}

export function isAccessTokenExpired(
  claims: AccessTokenClaims,
  now: number,
): boolean {
  return claims.expiresAt * 1000 <= now;
}
