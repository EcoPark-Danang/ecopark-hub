import 'server-only';

import { serverFetchForPage } from '@/lib/api/server';

import {
  type ReportDetail,
  reportDetailSchema,
} from '../schemas/report-detail';

export function getReportDetail(
  accessToken: string,
  reportId: number,
): Promise<ReportDetail> {
  return serverFetchForPage(`/reports/${reportId}`, {
    method: 'GET',
    token: accessToken,
    schema: reportDetailSchema,
  });
}
