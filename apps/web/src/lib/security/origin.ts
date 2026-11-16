import 'server-only';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { getServerEnv } from '@/lib/config/env';

import { ApiError } from '../api/errors';

function forbidden(): never {
  throw new ApiError({
    status: 403,
    code: 'FORBIDDEN',
    message: ERROR_CATALOG.FORBIDDEN.message,
  });
}

function originOf(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function assertSameOrigin(request: Request): void {
  const configuredOrigin = originOf(getServerEnv().WEB_ORIGIN);
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  if (!configuredOrigin) {
    forbidden();
  }

  if (origin !== null) {
    if (originOf(origin) !== configuredOrigin) {
      forbidden();
    }
    return;
  }

  if (referer !== null) {
    if (originOf(referer) !== configuredOrigin) {
      forbidden();
    }
    return;
  }

  forbidden();
}
