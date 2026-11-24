import { describe, expect, it } from 'vitest';

import {
  validateSubmitProgress,
  validateSubmitSections,
} from './report-submit.validation.js';
import { REPORT_STEPS } from './reports.constants.js';
import { REPORT_MESSAGES } from './reports.messages.js';

describe('report submit validation', () => {
  it('reports incomplete steps in public order', () => {
    const progress = REPORT_STEPS.map(({ internalKey }, index) => ({
      stepKey: internalKey,
      status:
        index === 1 || index === 4
          ? ('draft' as const)
          : ('completed' as const),
    }));

    expect(validateSubmitProgress(progress)).toEqual([
      {
        path: 'steps.environment-eco-industrial',
        message: REPORT_MESSAGES.stepNotCompleted,
      },
      {
        path: 'steps.byproduct-exchange',
        message: REPORT_MESSAGES.stepNotCompleted,
      },
    ]);
  });

  it('returns no issues when all six steps are completed', () => {
    expect(
      validateSubmitProgress(
        REPORT_STEPS.map(({ internalKey }) => ({
          stepKey: internalKey,
          status: 'completed' as const,
        })),
      ),
    ).toEqual([]);
  });

  it('revalidates normalized section values with complete schemas', () => {
    const issues = validateSubmitSections({
      'general-production': {},
    });

    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: 'sections.general-production.contactName',
        }),
      ]),
    );
  });
});
