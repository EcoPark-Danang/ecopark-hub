'use client';

import { useMutation } from '@tanstack/react-query';

import { confirmPasswordReset, requestPasswordReset } from '../api/auth.api';
import type { ForgotPasswordInput } from '../schemas';

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => requestPasswordReset(input),
  });
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      confirmPasswordReset(token, password),
  });
}
