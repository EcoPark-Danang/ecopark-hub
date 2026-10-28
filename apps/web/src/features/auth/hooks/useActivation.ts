'use client';

import { useRouter } from 'next/navigation';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { activateAccount } from '../api/auth.api';
import type { ActivationRequestInput } from '../schemas';

export function useActivateAccount() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ActivationRequestInput) => activateAccount(input),
    onSuccess: () => {
      queryClient.clear();
      router.replace('/doanh-nghiep/xac-nhan-thong-tin');
      router.refresh();
    },
  });
}
