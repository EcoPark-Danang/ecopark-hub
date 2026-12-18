import { apiFetch, apiFetchPaginated } from '@/lib/api/client';
import type { OffsetPaginationMeta } from '@/types/pagination';

import {
  type CreateBusinessInput,
  type UpdateBusinessInput,
  bulkInvitationResponseSchema,
  businessListResponseSchema,
  businessMutationResponseSchema,
  createBusinessResponseSchema,
  deleteBusinessResponseSchema,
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
  page?: number | undefined;
  limit?: number | undefined;
};

export type BusinessListResult = {
  items: Business[];
  total: number;
  stats: BusinessStats;
  pagination: OffsetPaginationMeta;
};

export async function fetchBusinesses(
  params?: FetchBusinessesParams,
): Promise<BusinessListResult> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.zoneId) query.set('zoneId', String(params.zoneId));
  if (params?.status) query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));

  const queryString = query.toString();
  const url = queryString
    ? `/api/businesses?${queryString}`
    : '/api/businesses';

  const { data, pagination } = await apiFetchPaginated(
    url,
    { method: 'GET' },
    businessListResponseSchema,
  );

  return {
    ...data,
    pagination,
  };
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

export function updateBusiness(id: number, input: UpdateBusinessInput) {
  return apiFetch(
    `/api/businesses/${id}`,
    { method: 'PATCH', body: input },
    businessMutationResponseSchema,
  );
}

export function deleteBusiness(id: number) {
  return apiFetch(
    `/api/businesses/${id}`,
    { method: 'DELETE' },
    deleteBusinessResponseSchema,
  );
}

export function sendBusinessInvitation(
  businessId: number,
  email?: string,
): Promise<SendInvitationResult> {
  return apiFetch(
    `/api/businesses/${businessId}/invitation`,
    { method: 'POST', ...(email === undefined ? {} : { body: { email } }) },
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
