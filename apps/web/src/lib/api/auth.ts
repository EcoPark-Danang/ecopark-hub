import 'server-only';

import { ERROR_CATALOG } from '@ecopark-hub/api-contract';

import { readAccessToken } from '@/lib/auth/cookies';

import { ApiError } from './errors';

/**
 * Resolves the authenticated user's access token from the HTTP-only cookie.
 *
 * This function only verifies that an access token exists. Token validity and
 * authorization are verified by the backend API.
 *
 * @returns The access token used to authenticate a backend request.
 * @throws {ApiError} With status 401 when the access token is missing.
 */
export async function requireAuthenticatedAccessToken(): Promise<string> {
  const accessToken = await readAccessToken();

  if (!accessToken) {
    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: ERROR_CATALOG.UNAUTHORIZED.message,
    });
  }

  return accessToken;
}
