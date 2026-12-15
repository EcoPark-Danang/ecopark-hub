import type { ReactNode } from 'react';

import type { BusinessDetail } from '@ecopark-hub/api-contract';

import type { ReportingStepKey } from '../config/reporting-steps';

export type ReportFormShellProps = {
  title: string;
  description: string;
  currentStep: ReportingStepKey;
  completedSteps: readonly ReportingStepKey[];
  children: ReactNode;
  alert?: ReactNode;
  devTools?: ReactNode;
};

/** What a step form needs from the report detail loaded by the page. */
export type ReportStepContext = {
  reportId: number;
  businessDetail?: BusinessDetail;
  version: number;
  completedSteps: readonly ReportingStepKey[];
  stepStatus: 'draft' | 'completed';
  /** Saved draft or completed values of this step; `null` when untouched. */
  section: Record<string, unknown> | null;
};
