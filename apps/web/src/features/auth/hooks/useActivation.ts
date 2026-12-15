'use client';

import { useRouter } from 'next/navigation';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { roleHome } from '@/types/role';

import { activateAccount } from '../api/auth.api';
import type { ActivationPayload } from '../schemas';

export function useActivateAccount() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ActivationPayload) => activateAccount(input),
    onSuccess: ({ user }) => {
      queryClient.clear();
      // Only business accounts have an onboarding step; staff accounts
      // cannot open the business portal and must land on their own home.
      router.replace(
        user.role === 'business' && user.onboardingRequired
          ? '/doanh-nghiep/xac-nhan-thong-tin'
          : roleHome(user.role),
      );
      router.refresh();
    },
  });
}
