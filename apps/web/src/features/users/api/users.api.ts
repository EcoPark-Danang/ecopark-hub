import { apiFetch, apiFetchPaginated } from '@/lib/api/client';

import {
  createUserInputSchema,
  createUserResponseSchema,
  updateUserInputSchema,
  updateUserResponseSchema,
  userInvitationResponseSchema,
  userListResponseSchema,
} from '../schemas';
import type { CreateUserInput, UpdateUserInput } from '../schemas';
import type { UserListResult } from '../types';

export type FetchUsersParams = {
  search?: string;
  status?: string;
  role?: string;
  page?: number;
  limit?: number;
};

export async function fetchUsers(
  params?: FetchUsersParams,
): Promise<UserListResult> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status && params.status !== 'all')
    query.set('status', params.status);
  if (params?.role && params.role !== 'all') query.set('role', params.role);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : '';

  const { data, pagination } = await apiFetchPaginated(
    `/api/users${suffix}`,
    { method: 'GET' },
    userListResponseSchema,
  );

  return { ...data, pagination };
}
export function createUser(input: CreateUserInput) {
  return apiFetch(
    '/api/users',
    { method: 'POST', body: createUserInputSchema.parse(input) },
    createUserResponseSchema,
  );
}
export function updateUser(id: number, input: UpdateUserInput) {
  return apiFetch(
    `/api/users/${id}`,
    { method: 'PATCH', body: updateUserInputSchema.parse(input) },
    updateUserResponseSchema,
  );
}
export function resendUserInvitation(id: number) {
  return apiFetch(
    `/api/users/${id}/invitation`,
    { method: 'POST' },
    userInvitationResponseSchema,
  );
}
export function disableUser(id: number) {
  return apiFetch(
    `/api/users/${id}/disable`,
    { method: 'PATCH' },
    createUserResponseSchema,
  );
}
export function enableUser(id: number) {
  return apiFetch(
    `/api/users/${id}/enable`,
    { method: 'PATCH' },
    createUserResponseSchema,
  );
}
