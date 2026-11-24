import { ZodError } from 'zod';

import type { ErrorIssue, ReportStepKey } from '@ecopark-hub/api-contract';

import type { ReportStepKey as InternalReportStepKey } from '@generated/prisma/enums.js';

import { REPORT_STEPS } from './reports.constants.js';
import { REPORT_MESSAGES } from './reports.messages.js';
import { validateCompletePayload } from './steps/report-step-registry.js';

type SubmitProgressRow = {
  stepKey: InternalReportStepKey;
  status: 'draft' | 'completed';
};

export function validateSubmitProgress(
  progress: readonly SubmitProgressRow[],
): ErrorIssue[] {
  const statusByKey = new Map(
    progress.map(({ stepKey, status }) => [stepKey, status]),
  );

  return REPORT_STEPS.flatMap(({ publicKey, internalKey }) =>
    statusByKey.get(internalKey) === 'completed'
      ? []
      : [
          {
            path: `steps.${publicKey}`,
            message: REPORT_MESSAGES.stepNotCompleted,
          },
        ],
  );
}

export function validateSubmitSections(
  sections: Partial<Record<ReportStepKey, unknown>>,
): ErrorIssue[] {
  return REPORT_STEPS.flatMap(({ publicKey }) => {
    const section = sections[publicKey];
    if (section === null || section === undefined) {
      return [
        {
          path: `sections.${publicKey}`,
          message: REPORT_MESSAGES.sectionMissing,
        },
      ];
    }

    try {
      validateCompletePayload(publicKey, section);
      return [];
    } catch (error) {
      if (!(error instanceof ZodError)) throw error;
      return error.issues.map((issue) => ({
        path: ['sections', publicKey, ...issue.path.map(String)].join('.'),
        message: issue.message,
      }));
    }
  });
}
