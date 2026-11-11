import type { ReactNode } from 'react';

import type { ReportingStepKey } from '../config/reporting-steps';

export type ReportFormShellProps = {
  title: string;
  description: string;
  currentStep: ReportingStepKey;
  completedSteps: readonly ReportingStepKey[];
  children: ReactNode;
  alert?: ReactNode;
  footer?: ReactNode;
};
