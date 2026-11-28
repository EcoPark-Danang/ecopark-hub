import type { Route } from 'next';

import {
  REPORT_STEP_KEYS,
  type ReportStepKey,
} from '@ecopark-hub/api-contract';

import type {
  ReportSetupBusiness,
  ReportSetupPeriod,
} from './schemas/report-setup';

export const REPORT_STEP_HREFS = {
  'general-production': '/doanh-nghiep/bao-cao/nop-bao-cao/1',
  'environment-eco-industrial': '/doanh-nghiep/bao-cao/nop-bao-cao/2',
  'wastewater-reuse': '/doanh-nghiep/bao-cao/nop-bao-cao/3',
  'solid-waste': '/doanh-nghiep/bao-cao/nop-bao-cao/4',
  'byproduct-exchange': '/doanh-nghiep/bao-cao/nop-bao-cao/5',
  emissions: '/doanh-nghiep/bao-cao/nop-bao-cao/6',
} as const;

export const REPORT_HISTORY_HREF = '/doanh-nghiep/bao-cao/lich-su';

export const REPORT_SETUP_HREF = '/doanh-nghiep/bao-cao/nop-bao-cao';

/** Step URL of a report; every step page needs the report id. */
export function reportStepHref(
  stepKey: ReportStepKey,
  reportId: number,
): Route {
  return `${REPORT_STEP_HREFS[stepKey]}?reportId=${reportId}` as Route;
}

export function previousReportStep(
  stepKey: ReportStepKey,
): ReportStepKey | undefined {
  return REPORT_STEP_KEYS[REPORT_STEP_KEYS.indexOf(stepKey) - 1];
}

export function nextReportStep(
  stepKey: ReportStepKey,
): ReportStepKey | undefined {
  return REPORT_STEP_KEYS[REPORT_STEP_KEYS.indexOf(stepKey) + 1];
}

export function isAllowedReportFile(file: File): boolean {
  const allowed = ['pdf', 'doc', 'docx', 'zip'];
  const extension = file.name.split('.').pop()?.toLowerCase();

  return Boolean(
    extension && allowed.includes(extension) && file.size <= 25 * 1024 * 1024,
  );
}

/**
 * First step named by submit issues: `steps.<key>` for `REPORT_NOT_READY`,
 * `sections.<key>.…` for `VALIDATION_ERROR` (contract 4.6).
 */
export function firstIssueStep(
  issues: readonly { path: string }[],
): ReportStepKey | undefined {
  const keys = new Set(
    issues.map(({ path }) => path.split('.')[1]).filter(Boolean),
  );
  return REPORT_STEP_KEYS.find((key) => keys.has(key));
}

export function buildStep0ReportSetupKey(input: {
  businessLocked: boolean;
  businesses: readonly ReportSetupBusiness[];
  periods: readonly ReportSetupPeriod[];
}): string {
  return JSON.stringify(input);
}
