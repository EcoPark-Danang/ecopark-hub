import 'server-only';

import { serverFetchForPage } from '@/lib/api/server';

import { type ReportSetup, reportSetupSchema } from '../schemas/report-setup';

/**
 * Loads Step 0 options. A business account always gets its own business and
 * periods; staff get the business list, plus periods when `businessId` is set.
 */
export function getReportSetup(
  accessToken: string,
  businessId?: number,
): Promise<ReportSetup> {
  const query = businessId === undefined ? '' : `?businessId=${businessId}`;
  return serverFetchForPage(`/reports/setup${query}`, {
    method: 'GET',
    token: accessToken,
    schema: reportSetupSchema,
  });
}
