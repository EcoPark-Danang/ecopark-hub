import { apiFetch } from '@/lib/api/client';

import {
  createUserInputSchema,
  createUserResponseSchema,
  userInvitationResponseSchema,
  userListResponseSchema,
} from '../schemas';
import type { CreateUserInput } from '../schemas';
import type { UserListResult } from '../types';

export type FetchUsersParams = {
  search?: string;
  status?: string;
  role?: string;
};
export function fetchUsers(params?: FetchUsersParams): Promise<UserListResult> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status && params.status !== 'all')
    query.set('status', params.status);
  if (params?.role && params.role !== 'all') query.set('role', params.role);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiFetch(
    `/api/users${suffix}`,
    { method: 'GET' },
    userListResponseSchema,
  );
}
export function createUser(input: CreateUserInput) {
  return apiFetch(
    '/api/users',
    { method: 'POST', body: createUserInputSchema.parse(input) },
    createUserResponseSchema,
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
