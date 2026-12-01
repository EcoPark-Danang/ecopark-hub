import 'server-only';

import {
  type BusinessDetail,
  businessDetailSchema,
} from '@ecopark-hub/api-contract';

import { serverFetchForPage } from '@/lib/api/server';

export function getBusinessDetail(
  accessToken: string,
  businessId: number,
): Promise<BusinessDetail> {
  return serverFetchForPage(`/businesses/${businessId}`, {
    method: 'GET',
    token: accessToken,
    schema: businessDetailSchema,
  });
}
