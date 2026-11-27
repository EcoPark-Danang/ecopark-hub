import 'server-only';

import {
  type ReportHistoryListData,
  type ReportHistoryQuery,
  reportHistoryListDataSchema,
  reportHistoryQuerySchema,
} from '@ecopark-hub/api-contract';

import {
  type PaginatedServerResponse,
  serverFetchPaginatedForPage,
} from '@/lib/api/server';

export function buildReportHistoryPath(
  query: Pick<ReportHistoryQuery, 'page' | 'limit' | 'status' | 'search'>,
): string {
  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit),
  });

  if (query.status) params.set('status', query.status);
  if (query.search) params.set('search', query.search);

  return `/reports/history?${params.toString()}`;
}

export function parseReportHistoryQuery(
  searchParams: Record<string, string | string[] | undefined>,
): ReportHistoryQuery | null {
  const result = reportHistoryQuerySchema.safeParse(searchParams);
  return result.success ? result.data : null;
}

export function getReportHistory(
  accessToken: string,
  query: Pick<ReportHistoryQuery, 'page' | 'limit' | 'status' | 'search'>,
): Promise<PaginatedServerResponse<ReportHistoryListData>> {
  return serverFetchPaginatedForPage(buildReportHistoryPath(query), {
    method: 'GET',
    token: accessToken,
    schema: reportHistoryListDataSchema,
  });
}
