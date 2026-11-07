import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';
import { sessionUserSchema } from '@/types/session';

import {
  type ActivationPayload,
  type ForgotPasswordInput,
  type LoginInput,
} from '../schemas';
import type { AuthResult } from '../types';

const authResultSchema = z.object({ user: sessionUserSchema });

export function activateAccount(input: ActivationPayload): Promise<AuthResult> {
  return apiFetch(
    '/api/auth/activation',
    {
      method: 'POST',
      body: input,
    },
    authResultSchema,
  );
}

export function login(input: LoginInput): Promise<AuthResult> {
  return apiFetch(
    '/api/auth/login',
    { method: 'POST', body: input },
    authResultSchema,
  );
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<void> {
  await apiFetch(
    '/api/auth/password-reset/request',
    { method: 'POST', body: input },
    z.object({ status: z.literal('accepted') }),
  );
}

export async function confirmPasswordReset(
  token: string,
  password: string,
): Promise<void> {
  await apiFetch(
    '/api/auth/password-reset',
    { method: 'POST', body: { token, password } },
    z.void(),
  );
}

export async function logout(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' }, z.void());
}
