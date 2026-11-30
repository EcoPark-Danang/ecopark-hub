import 'server-only';

import {
  type ReportReviewQueueListData,
  type ReportReviewQueueQuery,
  reportReviewQueueListDataSchema,
} from '@ecopark-hub/api-contract';

import {
  type PaginatedServerResponse,
  serverFetchPaginatedForPage,
} from '@/lib/api/server';

export type ReportReviewQueueFetchQuery = Partial<
  Pick<
    ReportReviewQueueQuery,
    'page' | 'limit' | 'search' | 'businessId' | 'submittedFrom' | 'submittedTo'
  >
>;

export function buildReportReviewQueuePath(
  query: ReportReviewQueueFetchQuery = {},
): string {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set('page', String(query.page));
  if (query.limit !== undefined) params.set('limit', String(query.limit));
  if (query.search) params.set('search', query.search);
  if (query.businessId !== undefined) {
    params.set('businessId', String(query.businessId));
  }
  if (query.submittedFrom) params.set('submittedFrom', query.submittedFrom);
  if (query.submittedTo) params.set('submittedTo', query.submittedTo);

  const queryString = params.toString();
  return queryString
    ? `/reports/review-queue?${queryString}`
    : '/reports/review-queue';
}

export function getReportReviewQueue(
  accessToken: string,
  query: ReportReviewQueueFetchQuery = {},
): Promise<PaginatedServerResponse<ReportReviewQueueListData>> {
  return serverFetchPaginatedForPage(buildReportReviewQueuePath(query), {
    method: 'GET',
    token: accessToken,
    schema: reportReviewQueueListDataSchema,
  });
}
