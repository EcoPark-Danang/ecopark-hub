import { apiFetch } from '@/lib/api/client';

import {
  type CreateReportDraftInput,
  type ReportSetup,
  type ReportSummary,
  reportSetupSchema,
  reportSummarySchema,
} from '../schemas/report-setup';

export function fetchReportSetup(businessId: number): Promise<ReportSetup> {
  return apiFetch(
    `/api/reports/setup?businessId=${businessId}`,
    { method: 'GET' },
    reportSetupSchema,
  );
}

/** Creates the draft for the pair, or resumes the existing editable report. */
export function createReportDraft(
  input: CreateReportDraftInput,
): Promise<ReportSummary> {
  return apiFetch(
    '/api/reports/drafts',
    { method: 'POST', body: input },
    reportSummarySchema,
  );
}
