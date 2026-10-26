import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';
import { sessionUserSchema } from '@/types/session';

import {
  type LoginInput,
  type RegisterRequestInput,
  registerStatusSchema,
} from '../schemas';
import type { AuthResult, RegisterResult } from '../types';

const authResultSchema = z.object({ user: sessionUserSchema });

export function login(input: LoginInput): Promise<AuthResult> {
  return apiFetch(
    '/api/auth/login',
    { method: 'POST', body: input },
    authResultSchema,
  );
}

export function register(input: RegisterRequestInput): Promise<RegisterResult> {
  return apiFetch(
    '/api/auth/register',
    { method: 'POST', body: input },
    registerStatusSchema,
  );
}

export async function logout(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' }, z.void());
}
