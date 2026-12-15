import {
  REPORT_STEP_KEYS,
  type ReportStepKey,
} from '@ecopark-hub/api-contract';

import {
  completeReportStep,
  saveReportStepDraft,
  submitReport,
} from '../api/report-steps.api';
import type { Step1GeneralProductionValues } from '../schemas/step1-general-production';
import {
  type RandomSource,
  generateStepSamplePayload,
} from './report-sample-generator';

export type DevAutofillMode = 'to-step-6' | 'submit';

export type DevAutofillProgress = {
  stepNumber: number;
  totalSteps: number;
  phase: 'filling' | 'submitting';
};

export type RunDevAutofillParams = {
  reportId: number;
  currentStep: ReportStepKey;
  version: number;
  mode: DevAutofillMode;
  existingStep1?: Partial<Step1GeneralProductionValues>;
  onProgress?: (progress: DevAutofillProgress) => void;
  onVersionChange?: (nextVersion: number) => void;
  rng?: RandomSource;
};

export type RunDevAutofillResult = {
  version: number;
  submitted: boolean;
};

/**
 * Sequentially completes report steps using generated sample payloads,
 * carrying the updated `version` (`If-Match`) from each server response.
 *
 * - `to-step-6`: completes steps from `currentStep` through step 5 and saves a
 *   sample draft for step 6 (if step 6 is still a draft) so the user lands on a
 *   prefilled step 6 ready to review, save draft, or submit.
 * - `submit`: completes steps from `currentStep` through step 6 and submits
 *   the report directly into `under_review`.
 */
export async function runDevAutofill({
  reportId,
  currentStep,
  version,
  mode,
  existingStep1,
  onProgress,
  onVersionChange,
  rng,
}: RunDevAutofillParams): Promise<RunDevAutofillResult> {
  const startIndex = REPORT_STEP_KEYS.indexOf(currentStep);
  const totalSteps = REPORT_STEP_KEYS.length;
  const lastCompleteIndex = mode === 'submit' ? totalSteps - 1 : totalSteps - 2;
  const generatorOptions = {
    ...(existingStep1 ? { existingStep1 } : {}),
    ...(rng ? { rng } : {}),
  };

  let currentVersion = version;
  let step6Status: 'draft' | 'completed' | undefined;

  for (let index = startIndex; index <= lastCompleteIndex; index += 1) {
    const stepKey = REPORT_STEP_KEYS[index];
    if (!stepKey) continue;

    onProgress?.({
      stepNumber: index + 1,
      totalSteps,
      phase: 'filling',
    });

    const detail = await completeReportStep({
      reportId,
      stepKey,
      version: currentVersion,
      data: generateStepSamplePayload(stepKey, generatorOptions),
    });
    currentVersion = detail.version;
    onVersionChange?.(currentVersion);
    step6Status = detail.progress.emissions.status;
  }

  if (mode === 'to-step-6') {
    if (step6Status === 'draft') {
      onProgress?.({
        stepNumber: totalSteps,
        totalSteps,
        phase: 'filling',
      });
      const detail = await saveReportStepDraft({
        reportId,
        stepKey: 'emissions',
        version: currentVersion,
        data: generateStepSamplePayload('emissions', generatorOptions),
      });
      currentVersion = detail.version;
      onVersionChange?.(currentVersion);
    }
    return { version: currentVersion, submitted: false };
  }

  onProgress?.({
    stepNumber: totalSteps,
    totalSteps,
    phase: 'submitting',
  });
  const submitted = await submitReport({
    reportId,
    version: currentVersion,
  });
  onVersionChange?.(submitted.version);
  return { version: submitted.version, submitted: true };
}
