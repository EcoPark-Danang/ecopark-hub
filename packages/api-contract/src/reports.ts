import { z } from 'zod';

export const REPORT_STEP_KEYS = [
  'general-production',
  'environment-eco-industrial',
  'wastewater-reuse',
  'solid-waste',
  'byproduct-exchange',
  'emissions',
] as const;

export type ReportStepKey = (typeof REPORT_STEP_KEYS)[number];

export const reportStepKeySchema = z.enum(REPORT_STEP_KEYS);

export const REPORT_STEP_STATUS_VALUES = ['draft', 'completed'] as const;

export type ReportStepStatus = (typeof REPORT_STEP_STATUS_VALUES)[number];

export const reportStepStatusSchema = z.enum(REPORT_STEP_STATUS_VALUES);

export const REPORT_STATUS_VALUES = [
  'draft',
  'under_review',
  'approved',
  'rejected',
  'overdue',
] as const;

export type ReportStatus = (typeof REPORT_STATUS_VALUES)[number];

export const reportStatusSchema = z.enum(REPORT_STATUS_VALUES);

export const REPORT_REVIEW_DECISION_VALUES = ['approved', 'rejected'] as const;

export type ReportReviewDecision =
  (typeof REPORT_REVIEW_DECISION_VALUES)[number];

export const reportReviewRequestSchema = z.strictObject({
  decision: z.enum(REPORT_REVIEW_DECISION_VALUES),
  comment: z.string().trim().max(1000).optional(),
});

export type ReportReviewRequest = z.infer<typeof reportReviewRequestSchema>;

export type ReportId = number;
export type BusinessId = number;
export type ReportPeriodId = number;

export type ReportProgressItem = {
  status: ReportStepStatus;
  completedAt: string | null;
  completedById: number | null;
};

export type ReportProgress = Record<ReportStepKey, ReportProgressItem>;

export type ReportSummary = {
  id: ReportId;
  status: ReportStatus;
  version: number;
  currentStep: ReportStepKey | null;
  completedSteps: ReportStepKey[];
};

export type ReportDetail = {
  id: ReportId;
  businessId: BusinessId;
  periodId: ReportPeriodId;
  status: ReportStatus;
  version: number;
  currentStep: ReportStepKey | null;
  completedSteps: ReportStepKey[];
  progress: ReportProgress;
  businessSnapshot: {
    name: string;
    taxCode: string;
    address: string | null;
  } | null;
  periodSnapshot: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;
  sections: Record<ReportStepKey, Record<string, unknown> | null>;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  reviewedById?: number | null;
  reviewedAt: string | null;
  reviewNote?: string | null;
};

export const REPORT_ERROR_CODES = [
  'PRECONDITION_REQUIRED',
  'REPORT_EDIT_CONFLICT',
  'REPORT_IMMUTABLE',
  'STEP_ORDER_CONFLICT',
  'STEP_ALREADY_COMPLETED',
  'REPORT_NOT_READY',
  'REPORT_STATUS_INVALID',
  'PERIOD_NOT_ELIGIBLE',
] as const;

export type ReportErrorCode = (typeof REPORT_ERROR_CODES)[number];
