import { ERROR_CATALOG, ERROR_CODES } from './error-catalog.js';
import {
  REPORT_ERROR_CODES,
  REPORT_STATUS_VALUES,
  REPORT_STEP_KEYS,
  reportStatusSchema,
  reportStepKeySchema,
} from './reports.js';
import { describe, expect, it } from 'vitest';

describe('report submission contract', () => {
  it('exposes the six steps in UI order', () => {
    expect(REPORT_STEP_KEYS).toEqual([
      'general-production',
      'environment-eco-industrial',
      'wastewater-reuse',
      'solid-waste',
      'byproduct-exchange',
      'emissions',
    ]);
    expect(reportStepKeySchema.safeParse('emissions').success).toBe(true);
    expect(reportStepKeySchema.safeParse('attachments').success).toBe(false);
  });

  it('exposes only public report lifecycle statuses', () => {
    expect(REPORT_STATUS_VALUES).toEqual([
      'draft',
      'under_review',
      'approved',
      'rejected',
      'overdue',
    ]);
    expect(reportStatusSchema.safeParse('under_review').success).toBe(true);
    expect(reportStatusSchema.safeParse('submitted').success).toBe(false);
  });

  it('registers report-specific errors in the shared catalog', () => {
    expect(REPORT_ERROR_CODES).toEqual([
      'PRECONDITION_REQUIRED',
      'REPORT_EDIT_CONFLICT',
      'REPORT_IMMUTABLE',
      'STEP_ORDER_CONFLICT',
      'STEP_ALREADY_COMPLETED',
      'REPORT_NOT_READY',
      'REPORT_STATUS_INVALID',
      'PERIOD_NOT_ELIGIBLE',
    ]);

    for (const code of REPORT_ERROR_CODES) {
      expect(ERROR_CODES[code]).toBe(code);
      expect(ERROR_CATALOG[code]).toMatchObject({
        status: expect.any(Number),
        retryable: expect.any(Boolean),
        message: expect.any(String),
      });
    }
  });
});
