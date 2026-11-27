import 'server-only';
import type { ZodType } from 'zod';

import { requireAuthenticatedAccessToken } from './auth';
import {
  serverFetch,
  serverFetchPaginated,
  serverFetchWithStatus,
} from './server';
import type {
  PaginatedServerResponse,
  ServerFetchWithStatusResponse,
} from './server';

export type AuthenticatedFetchOptions<T> = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  schema: ZodType<T>;
};

/**
 * Executes an authenticated backend request from a server-side context.
 *
 * The access token is read from the HTTP-only cookie and forwarded to the
 * backend through `serverFetch`. This function does not perform authorization
 * checks or refresh expired tokens.
 *
 * @typeParam T - Expected response data type.
 * @param path - Backend API path.
 * @param options - HTTP method, request body, timeout and response schema.
 * @returns The validated response data.
 * @throws {ApiError} When authentication is missing or the backend request fails.
 */
export async function authenticatedFetch<T>(
  path: string,
  options: AuthenticatedFetchOptions<T>,
): Promise<T> {
  const accessToken = await requireAuthenticatedAccessToken();

  return serverFetch(path, { ...options, token: accessToken });
}

/**
 * Executes an authenticated backend request that returns paginated data.
 *
 * Authentication behavior is identical to `authenticatedFetch`; the
 * difference is that the response also contains validated pagination metadata.
 *
 * @typeParam T - Expected item collection type.
 * @param path - Backend API path.
 * @param options - HTTP method, request body, timeout and response schema.
 * @returns Validated response data and offset pagination metadata.
 * @throws {ApiError} When authentication is missing, the backend request fails,
 * or the pagination metadata is invalid.
 */
export async function authenticatedFetchPaginated<T>(
  path: string,
  options: AuthenticatedFetchOptions<T>,
): Promise<PaginatedServerResponse<T>> {
  const accessToken = await requireAuthenticatedAccessToken();

  return serverFetchPaginated(path, { ...options, token: accessToken });
}

/**
 * Same as `authenticatedFetch`, but also returns the upstream HTTP status so a
 * BFF route can forward it (for example 200 vs 201 on a generate endpoint).
 */
export async function authenticatedFetchWithStatus<T>(
  path: string,
  options: AuthenticatedFetchOptions<T>,
): Promise<ServerFetchWithStatusResponse<T>> {
  const accessToken = await requireAuthenticatedAccessToken();

  return serverFetchWithStatus(path, { ...options, token: accessToken });
}
