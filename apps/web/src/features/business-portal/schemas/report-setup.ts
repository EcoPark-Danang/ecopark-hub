import { z } from 'zod';

import {
  reportCycleTypeSchema,
  reportStatusSchema,
  reportStepKeySchema,
} from '@ecopark-hub/api-contract';

export const reportSummarySchema = z.object({
  id: z.number().int().positive(),
  status: reportStatusSchema,
  version: z.number().int().positive(),
  currentStep: reportStepKeySchema.nullable(),
  completedSteps: z.array(reportStepKeySchema),
});

export type ReportSummary = z.infer<typeof reportSummarySchema>;

export const REPORT_PERIOD_STATUS_VALUES = [
  'upcoming',
  'open',
  'closed',
  'archived',
  'configuration_required',
] as const;

export type ReportPeriodStatus = (typeof REPORT_PERIOD_STATUS_VALUES)[number];

export const reportSetupBusinessSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  taxCode: z.string(),
});

export type ReportSetupBusiness = z.infer<typeof reportSetupBusinessSchema>;

export const reportSetupPeriodSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  cycleType: reportCycleTypeSchema,
  startDate: z.string(),
  endDate: z.string(),
  submissionDeadline: z.string().nullable(),
  status: z.enum(REPORT_PERIOD_STATUS_VALUES),
  archivedAt: z.string().nullable(),
  report: reportSummarySchema.nullable(),
});

export type ReportSetupPeriod = z.infer<typeof reportSetupPeriodSchema>;

export const reportSetupSchema = z.object({
  businesses: z.array(reportSetupBusinessSchema),
  periods: z.array(reportSetupPeriodSchema),
});

export type ReportSetup = z.infer<typeof reportSetupSchema>;

export const reportSetupQuerySchema = z.object({
  businessId: z.coerce.number().int().positive().optional(),
});

export const createReportDraftInputSchema = z.object({
  businessId: z.number().int().positive().optional(),
  periodId: z.number().int().positive(),
});

export type CreateReportDraftInput = z.infer<
  typeof createReportDraftInputSchema
>;
