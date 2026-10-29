import { apiFetch } from '@/lib/api/client';

import {
  type CreateBusinessInput,
  bulkInvitationResponseSchema,
  businessListResponseSchema,
  createBusinessResponseSchema,
  sendInvitationResponseSchema,
} from '../schemas';
import type {
  BulkInvitationResult,
  Business,
  BusinessStats,
  SendInvitationResult,
} from '../types';

export type FetchBusinessesParams = {
  search?: string | undefined;
  zoneId?: number | undefined;
  status?: string | undefined;
};

export type BusinessListResult = {
  items: Business[];
  total: number;
  stats: BusinessStats;
};

export function fetchBusinesses(
  params?: FetchBusinessesParams,
): Promise<BusinessListResult> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.zoneId) query.set('zoneId', String(params.zoneId));
  if (params?.status) query.set('status', params.status);

  const queryString = query.toString();
  const url = queryString
    ? `/api/businesses?${queryString}`
    : '/api/businesses';

  return apiFetch(url, { method: 'GET' }, businessListResponseSchema);
}

export function createBusiness(input: CreateBusinessInput) {
  return apiFetch(
    '/api/businesses',
    {
      method: 'POST',
      body: input,
    },
    createBusinessResponseSchema,
  );
}

export function sendBusinessInvitation(
  businessId: number,
): Promise<SendInvitationResult> {
  return apiFetch(
    `/api/businesses/${businessId}/invitation`,
    { method: 'POST' },
    sendInvitationResponseSchema,
  );
}

export function sendBulkBusinessInvitations(
  businessIds: number[],
): Promise<BulkInvitationResult> {
  return apiFetch(
    '/api/businesses/invitations',
    { method: 'POST', body: { businessIds } },
    bulkInvitationResponseSchema,
  );
}
