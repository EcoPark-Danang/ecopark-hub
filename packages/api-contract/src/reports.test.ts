import { ERROR_CATALOG, ERROR_CODES } from './error-catalog.js';
import {
  REPORT_ERROR_CODES,
  REPORT_REVIEW_DECISION_VALUES,
  REPORT_STATUS_VALUES,
  REPORT_STEP_KEYS,
  type ReportDetail,
  type ReportReviewRequest,
  type ReportSummary,
  reportReviewRequestSchema,
  reportStatusSchema,
  reportStepKeySchema,
  reportStepStatusSchema,
} from './reports.js';
import { describe, expect, expectTypeOf, it } from 'vitest';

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

  it('shares the database progress status values with the public contract', () => {
    expect(reportStepStatusSchema.safeParse('draft').success).toBe(true);
    expect(reportStepStatusSchema.safeParse('completed').success).toBe(true);
    expect(reportStepStatusSchema.safeParse('not_started').success).toBe(false);
    expect(reportStepStatusSchema.safeParse('in_progress').success).toBe(false);
  });

  it('supports all steps completed and exposes the review timestamp', () => {
    expectTypeOf<null>().toExtend<ReportSummary['currentStep']>();
    expectTypeOf<null>().toExtend<ReportDetail['currentStep']>();
    expectTypeOf<ReportDetail>()
      .toHaveProperty('reviewedAt')
      .toEqualTypeOf<string | null>();
    expectTypeOf<ReportDetail>()
      .toHaveProperty('reviewedById')
      .toEqualTypeOf<number | null | undefined>();
    expectTypeOf<ReportDetail>()
      .toHaveProperty('reviewNote')
      .toEqualTypeOf<string | null | undefined>();
  });

  it('exposes the approve and reject decision contract', () => {
    expect(REPORT_REVIEW_DECISION_VALUES).toEqual(['approved', 'rejected']);
    expect(reportReviewRequestSchema.parse({ decision: 'approved' })).toEqual({
      decision: 'approved',
    });
    expect(
      reportReviewRequestSchema.parse({
        decision: 'rejected',
        comment: 'Bổ sung số liệu COD.',
      }),
    ).toEqual({
      decision: 'rejected',
      comment: 'Bổ sung số liệu COD.',
    });
    expectTypeOf<ReportReviewRequest>().toEqualTypeOf<{
      decision: 'approved' | 'rejected';
      comment?: string | undefined;
    }>();
  });

  it('rejects invalid review request shapes', () => {
    expect(
      reportReviewRequestSchema.safeParse({ decision: 'needs_revision' })
        .success,
    ).toBe(false);
    expect(
      reportReviewRequestSchema.safeParse({
        decision: 'approved',
        unexpected: true,
      }).success,
    ).toBe(false);
    expect(
      reportReviewRequestSchema.safeParse({
        decision: 'approved',
        comment: 'x'.repeat(1001),
      }).success,
    ).toBe(false);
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
