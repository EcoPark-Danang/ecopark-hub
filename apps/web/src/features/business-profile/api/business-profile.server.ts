import 'server-only';

import { serverFetch } from '@/lib/api/server';

import { type BusinessPortal, businessPortalSchema } from '../schemas';

export function getBusinessPortal(
  accessToken: string,
): Promise<BusinessPortal> {
  return serverFetch('/portal/business', {
    token: accessToken,
    schema: businessPortalSchema,
  });
}
