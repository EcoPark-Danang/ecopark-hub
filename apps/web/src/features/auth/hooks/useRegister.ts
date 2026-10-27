'use client';

import { useMutation } from '@tanstack/react-query';

import { register } from '../api/auth.api';
import type { RegisterRequestInput } from '../schemas';

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterRequestInput) => register(input),
  });
}
