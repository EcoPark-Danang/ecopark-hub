'use client';

import type { Route } from 'next';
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
      router.replace(
        (user.role === 'business' && user.onboardingRequired
          ? '/doanh-nghiep/xac-nhan-thong-tin'
          : (safeNext(next) ?? roleHome(user.role))) as Route,
      );
      router.refresh();
    },
  });
}
