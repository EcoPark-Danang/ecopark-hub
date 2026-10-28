'use client';

import { useRouter } from 'next/navigation';

import { useMutation } from '@tanstack/react-query';

import { confirmBusinessOnboarding } from '../api/business-profile.api';
import type { BusinessOnboardingRequest } from '../schemas';

export function useConfirmBusinessOnboarding() {
  const router = useRouter();

  return useMutation({
    mutationFn: (input: BusinessOnboardingRequest) =>
      confirmBusinessOnboarding(input),
    onSuccess: () => {
      router.replace('/doanh-nghiep');
      router.refresh();
    },
  });
}
