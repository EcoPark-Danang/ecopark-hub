import { notFound, redirect } from 'next/navigation';

import 'server-only';

import {
  REPORT_STEP_KEYS,
  type ReportStepKey,
} from '@ecopark-hub/api-contract';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getBusinessDetail } from '@/features/businesses/api/business-detail.server';
import { ApiError } from '@/lib/api/errors';
import { getCurrentUser } from '@/lib/auth/current-user';

import { getReportDetail } from '../api/report-detail.server';
import { REPORT_SETUP_HREF, reportStepHref } from '../report-form-helpers';
import { type ReportDetail, reportIdSchema } from '../schemas/report-detail';
import type { ReportStepContext } from '../types/report-form';
import { Step1GeneralProduction } from './Step1GeneralProduction';
import { Step2EnvEcoIndustrial } from './Step2EnvEcoIndustrial';
import { Step3WastewaterReuse } from './Step3WastewaterReuse';
import { Step4SolidWaste } from './Step4SolidWaste';
import { Step5ByproductExchange } from './Step5ByproductExchange';
import { Step6Emissions } from './Step6Emissions';

async function loadReport(accessToken: string, reportId: number) {
  try {
    return await getReportDetail(accessToken, reportId);
  } catch (error) {
    // Foreign and missing reports both answer 404 (contract 4.3).
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

/** Steps cannot be skipped: send the user to the first incomplete one. */
function firstReachableStep(
  detail: ReportDetail,
  stepKey: ReportStepKey,
): ReportStepKey {
  const firstIncomplete = REPORT_STEP_KEYS.find(
    (key) => detail.progress[key].status !== 'completed',
  );
  if (!firstIncomplete) return stepKey;
  return REPORT_STEP_KEYS.indexOf(stepKey) >
    REPORT_STEP_KEYS.indexOf(firstIncomplete)
    ? firstIncomplete
    : stepKey;
}

function StepForm({
  stepKey,
  report,
}: {
  stepKey: ReportStepKey;
  report: ReportStepContext;
}) {
  switch (stepKey) {
    case 'general-production':
      return <Step1GeneralProduction report={report} />;
    case 'environment-eco-industrial':
      return <Step2EnvEcoIndustrial report={report} />;
    case 'wastewater-reuse':
      return <Step3WastewaterReuse report={report} />;
    case 'solid-waste':
      return <Step4SolidWaste report={report} />;
    case 'byproduct-exchange':
      return <Step5ByproductExchange report={report} />;
    case 'emissions':
      return <Step6Emissions report={report} />;
  }
}

export async function ReportStepContent({
  stepKey,
  reportIdParam,
}: {
  stepKey: ReportStepKey;
  reportIdParam: string | string[] | undefined;
}) {
  const reportId = reportIdSchema.safeParse(reportIdParam);
  if (!reportId.success) redirect(REPORT_SETUP_HREF);

  const session = await getCurrentUser();
  if (session.status === 'unavailable') return <SessionUnavailable />;

  const detail = await loadReport(session.accessToken, reportId.data);
  const reachable = firstReachableStep(detail, stepKey);
  if (reachable !== stepKey) redirect(reportStepHref(reachable, detail.id));

  const report: ReportStepContext = {
    reportId: detail.id,
    version: detail.version,
    completedSteps: detail.completedSteps,
    stepStatus: detail.progress[stepKey].status,
    section: detail.sections[stepKey],
  };

  if (stepKey === 'general-production') {
    report.businessDetail = await getBusinessDetail(
      session.accessToken,
      detail.businessId,
    );
  }

  // A new version remounts the form, so a refetch after a conflict shows the
  // latest server values.
  return <StepForm key={detail.version} report={report} stepKey={stepKey} />;
}
