'use client';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { confirmBusinessOnboarding } from '../api/business-profile.api';
import type { BusinessOnboardingRequest } from '../schemas';

type UseConfirmBusinessOnboardingOptions = {
  redirectTo?: Route;
  successMessage?: string;
};

export function useConfirmBusinessOnboarding(
  options: UseConfirmBusinessOnboardingOptions = {},
) {
  const router = useRouter();
  const redirectTo = options.redirectTo ?? ('/doanh-nghiep' as Route);

  return useMutation({
    mutationFn: (input: BusinessOnboardingRequest) =>
      confirmBusinessOnboarding(input),
    onSuccess: async () => {
      // The access token still carries the pre-onboarding
      // `onboardingRequired: true` claim; refresh it so the proxy guard
      // stops redirecting back to this page.
      await fetch('/api/auth/refresh', { method: 'POST' });
      if (options.successMessage) {
        toast.success(options.successMessage);
      }
      router.replace(redirectTo);
      router.refresh();
    },
  });
}
