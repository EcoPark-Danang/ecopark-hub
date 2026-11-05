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
    onSuccess: async () => {
      // The access token still carries the pre-onboarding
      // `onboardingRequired: true` claim; refresh it so the proxy guard
      // stops redirecting back to this page.
      await fetch('/api/auth/refresh', { method: 'POST' });
      router.replace('/doanh-nghiep');
      router.refresh();
    },
  });
}
