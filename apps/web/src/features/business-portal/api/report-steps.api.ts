import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { apiFetch } from '@/lib/api/client';

import {
  type ReportDetail,
  reportDetailSchema,
} from '../schemas/report-detail';

type ReportStepMutation = {
  reportId: number;
  stepKey: ReportStepKey;
  /** Report version the form was loaded with, sent as `If-Match`. */
  version: number;
  data: Record<string, unknown>;
};

function stepPath({ reportId, stepKey }: ReportStepMutation) {
  return `/api/reports/${reportId}/steps/${stepKey}`;
}

function ifMatch(version: number) {
  return { 'If-Match': `"${version}"` };
}

/** "Lưu nháp": stores the whole form as the step draft (contract 4.4). */
export function saveReportStepDraft(
  mutation: ReportStepMutation,
): Promise<ReportDetail> {
  return apiFetch(
    stepPath(mutation),
    {
      method: 'PATCH',
      body: { data: mutation.data },
      headers: ifMatch(mutation.version),
    },
    reportDetailSchema,
  );
}

/** "Tiếp tục": validates and completes the step (contract 4.5). */
export function completeReportStep(
  mutation: ReportStepMutation,
): Promise<ReportDetail> {
  return apiFetch(
    `${stepPath(mutation)}/complete`,
    {
      method: 'POST',
      body: { data: mutation.data },
      headers: ifMatch(mutation.version),
    },
    reportDetailSchema,
  );
}
