import { apiFetch } from '@/lib/api/client';

import {
  type BusinessOnboardingRequest,
  type BusinessPortal,
  businessPortalSchema,
} from '../schemas';

export function confirmBusinessOnboarding(
  input: BusinessOnboardingRequest,
): Promise<BusinessPortal> {
  return apiFetch(
    '/api/portal/business/onboarding',
    { method: 'PUT', body: input },
    businessPortalSchema,
  );
}
