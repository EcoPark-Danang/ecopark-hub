import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';

import {
  type ChangePasswordInput,
  type ProfileUpdateInput,
  type ProfileUser,
  profileResultSchema,
} from '../schemas';

export async function getProfile(): Promise<ProfileUser> {
  const result = await apiFetch('/api/profile', {}, profileResultSchema);
  return result.user;
}

export async function updateProfile(
  input: ProfileUpdateInput,
): Promise<ProfileUser> {
  const result = await apiFetch(
    '/api/profile',
    {
      method: 'PATCH',
      body: {
        fullName: input.fullName,
        phone: input.phone.length === 0 ? null : input.phone,
      },
    },
    profileResultSchema,
  );

  return result.user;
}

export async function changePassword(
  input: ChangePasswordInput,
): Promise<void> {
  await apiFetch(
    '/api/profile/change-password',
    { method: 'POST', body: input },
    z.void(),
  );
}
