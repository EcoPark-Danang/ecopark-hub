'use client';

import { useRouter } from 'next/navigation';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { safeNext } from '@/lib/auth/safe-next';
import { roleHome } from '@/types/role';

import { login } from '../api/auth.api';
import type { LoginInput } from '../schemas';

export function useLogin(next: string | null) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: ({ user }) => {
      queryClient.clear();
      router.replace(safeNext(next) ?? roleHome(user.role));
      router.refresh();
    },
  });
}
