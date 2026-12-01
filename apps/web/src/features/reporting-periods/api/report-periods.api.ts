import { z } from 'zod';

import {
  type CreateReportPeriodRequest,
  type GenerateReportPeriodsRequest,
  type ReportCycleType,
  type ReportCycleTypeOption,
  type ReportPeriod,
  type ReportPeriodStats,
  type ReportPeriodStatus,
  type UpdateReportPeriodRequest,
  generateReportPeriodsResponseSchema,
  reportCycleTypeOptionSchema,
  reportPeriodSchema,
  reportPeriodStatsSchema,
} from '@ecopark-hub/api-contract';

import { apiFetch, apiFetchPaginated } from '@/lib/api/client';
import type { OffsetPaginationMeta } from '@/types/pagination';

export type FetchReportPeriodsParams = {
  search?: string | undefined;
  status?: ReportPeriodStatus | undefined;
  cycleType?: ReportCycleType | undefined;
  year?: number | undefined;
  page?: number | undefined;
  limit?: number | undefined;
};

export type FetchReportPeriodStatsParams = {
  cycleType?: ReportCycleType | undefined;
  year?: number | undefined;
};

export type ReportPeriodListResult = {
  items: ReportPeriod[];
  pagination: OffsetPaginationMeta;
};

function withQuery(
  path: string,
  entries: [string, string | number | undefined][],
): string {
  const query = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const queryString = query.toString();
  return queryString ? `${path}?${queryString}` : path;
}

export async function fetchReportPeriods(
  params: FetchReportPeriodsParams = {},
): Promise<ReportPeriodListResult> {
  const { data, pagination } = await apiFetchPaginated(
    withQuery('/api/report-periods', [
      ['search', params.search],
      ['status', params.status],
      ['cycleType', params.cycleType],
      ['year', params.year],
      ['page', params.page],
      ['limit', params.limit],
    ]),
    { method: 'GET' },
    z.array(reportPeriodSchema),
  );

  return { items: data, pagination };
}

export function fetchReportCycleTypes(): Promise<ReportCycleTypeOption[]> {
  return apiFetch(
    '/api/report-periods/cycle-types',
    { method: 'GET' },
    z.array(reportCycleTypeOptionSchema),
  );
}

export function fetchReportPeriodStats(
  params: FetchReportPeriodStatsParams = {},
): Promise<ReportPeriodStats> {
  return apiFetch(
    withQuery('/api/report-periods/stats', [
      ['cycleType', params.cycleType],
      ['year', params.year],
    ]),
    { method: 'GET' },
    reportPeriodStatsSchema,
  );
}

export function createReportPeriod(
  input: CreateReportPeriodRequest,
): Promise<ReportPeriod> {
  return apiFetch(
    '/api/report-periods',
    { method: 'POST', body: input },
    reportPeriodSchema,
  );
}

export function updateReportPeriod(
  id: number,
  input: UpdateReportPeriodRequest,
): Promise<ReportPeriod> {
  return apiFetch(
    `/api/report-periods/${id}`,
    { method: 'PATCH', body: input },
    reportPeriodSchema,
  );
}

export function generateReportPeriods(input: GenerateReportPeriodsRequest) {
  return apiFetch(
    '/api/report-periods/generate',
    { method: 'POST', body: input },
    generateReportPeriodsResponseSchema,
  );
}

export function archiveReportPeriod(
  id: number,
  reason?: string,
): Promise<ReportPeriod> {
  return apiFetch(
    `/api/report-periods/${id}/archive`,
    {
      method: 'POST',
      ...(reason ? { body: { reason } } : {}),
    },
    reportPeriodSchema,
  );
}

export function unarchiveReportPeriod(id: number): Promise<ReportPeriod> {
  return apiFetch(
    `/api/report-periods/${id}/unarchive`,
    { method: 'POST' },
    reportPeriodSchema,
  );
}

export function deleteReportPeriod(id: number): Promise<void> {
  return apiFetch(
    `/api/report-periods/${id}`,
    { method: 'DELETE' },
    z.undefined(),
  );
}
