import 'server-only';

import { serverFetchForPage } from '@/lib/api/server';

import { type BusinessPortal, businessPortalSchema } from '../schemas';

export function getBusinessPortal(
  accessToken: string,
): Promise<BusinessPortal> {
  return serverFetchForPage('/portal/business', {
    token: accessToken,
    schema: businessPortalSchema,
  });
}
