import type { ReportStepContext } from '../types/report-form';

export function reportStepContext(
  overrides: Partial<ReportStepContext> = {},
): ReportStepContext {
  return {
    reportId: 77,
    version: 4,
    completedSteps: [],
    stepStatus: 'draft',
    section: null,
    ...overrides,
  };
}
