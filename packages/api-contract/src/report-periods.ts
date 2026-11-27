import { z } from 'zod';

const queryIntegerSchema = (minimum: number, maximum?: number) =>
  z
    .union([z.number(), z.string().regex(/^\d+$/)])
    .transform((value) => (typeof value === 'number' ? value : Number(value)))
    .pipe(
      maximum === undefined
        ? z.number().int().min(minimum)
        : z.number().int().min(minimum).max(maximum),
    );

export const RECURRING_REPORT_CYCLE_TYPES = [
  'monthly',
  'bimonthly',
  'quarterly',
  'every_4_months',
  'biannual',
  'annual',
] as const;

export const REPORT_CYCLE_TYPES = [
  ...RECURRING_REPORT_CYCLE_TYPES,
  'supplementary',
] as const;

export const REPORT_PERIOD_STATUS_VALUES = [
  'archived',
  'configuration_required',
  'upcoming',
  'open',
  'closed',
] as const;

export const reportCycleTypeSchema = z.enum(REPORT_CYCLE_TYPES);
export const recurringReportCycleTypeSchema = z.enum(
  RECURRING_REPORT_CYCLE_TYPES,
);
export const reportPeriodStatusSchema = z.enum(REPORT_PERIOD_STATUS_VALUES);

export type ReportCycleType = z.infer<typeof reportCycleTypeSchema>;
export type RecurringReportCycleType = z.infer<
  typeof recurringReportCycleTypeSchema
>;
export type ReportPeriodStatus = z.infer<typeof reportPeriodStatusSchema>;

const isoDateSchema = z.iso.date();
const periodNameSchema = z.string().trim().min(3).max(100);
const yearSchema = z.number().int().min(2000).max(2100);

export const reportPeriodSchema = z.strictObject({
  id: z.number().int().positive(),
  name: z.string().min(1),
  cycleType: reportCycleTypeSchema,
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  submissionDeadline: z.iso.datetime({ offset: true }).nullable(),
  status: reportPeriodStatusSchema,
  archivedAt: z.iso.datetime({ offset: true }).nullable(),
  archivedBy: z
    .strictObject({
      id: z.number().int().positive(),
      fullName: z.string().min(1),
    })
    .nullable(),
  reportCount: z.number().int().min(0),
  permissions: z.strictObject({
    canEditSchedule: z.boolean(),
    canDelete: z.boolean(),
    canArchive: z.boolean(),
    canUnarchive: z.boolean(),
  }),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export type ReportPeriod = z.infer<typeof reportPeriodSchema>;

export const reportCycleTypeOptionSchema = z.strictObject({
  id: z.number().int().positive(),
  code: reportCycleTypeSchema,
  name: z.string().min(1),
  monthCount: z.number().int().positive().nullable(),
});

export type ReportCycleTypeOption = z.infer<typeof reportCycleTypeOptionSchema>;

export const reportPeriodListQuerySchema = z.strictObject({
  page: queryIntegerSchema(1).default(1),
  limit: queryIntegerSchema(1, 100).default(20),
  search: z.string().trim().max(100).optional(),
  status: reportPeriodStatusSchema.optional(),
  cycleType: reportCycleTypeSchema.optional(),
  year: queryIntegerSchema(2000, 2100).optional(),
});

export type ReportPeriodListQuery = z.infer<typeof reportPeriodListQuerySchema>;

export const reportPeriodStatsQuerySchema = z.strictObject({
  cycleType: reportCycleTypeSchema.optional(),
  year: queryIntegerSchema(2000, 2100).optional(),
});

export type ReportPeriodStatsQuery = z.infer<
  typeof reportPeriodStatsQuerySchema
>;

export const reportPeriodStatsSchema = z.strictObject({
  open: z.number().int().min(0),
  upcoming: z.number().int().min(0),
  closed: z.number().int().min(0),
  configurationRequired: z.number().int().min(0),
  archived: z.number().int().min(0),
  closedThisYear: z.number().int().min(0),
});

export type ReportPeriodStats = z.infer<typeof reportPeriodStatsSchema>;

type DateFields = {
  startDate?: string | undefined;
  endDate?: string | undefined;
  submissionDeadlineDate?: string | undefined;
};

// Structural cross-field rules from the report-periods contract (2.1). Rules
// only run when both sides are present, so PATCH bodies are validated against
// merged values on the server.
function checkDateOrder(value: DateFields, ctx: z.RefinementCtx): void {
  if (
    value.startDate !== undefined &&
    value.endDate !== undefined &&
    value.endDate < value.startDate
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'endDate must not be before startDate',
    });
  }
  if (
    value.endDate !== undefined &&
    value.submissionDeadlineDate !== undefined &&
    value.submissionDeadlineDate < value.endDate
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['submissionDeadlineDate'],
      message: 'submissionDeadlineDate must not be before endDate',
    });
  }
}

export const createReportPeriodRequestSchema = z
  .strictObject({
    name: periodNameSchema,
    cycleType: reportCycleTypeSchema,
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    submissionDeadlineDate: isoDateSchema.optional(),
  })
  .superRefine(checkDateOrder);

export type CreateReportPeriodRequest = z.infer<
  typeof createReportPeriodRequestSchema
>;

export const updateReportPeriodRequestSchema = z
  .strictObject({
    name: periodNameSchema.optional(),
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
    submissionDeadlineDate: isoDateSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (Object.values(value).every((field) => field === undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one field is required',
      });
    }
    checkDateOrder(value, ctx);
  });

export type UpdateReportPeriodRequest = z.infer<
  typeof updateReportPeriodRequestSchema
>;

export const generateReportPeriodsRequestSchema = z.strictObject({
  year: yearSchema,
  cycleTypes: z
    .array(recurringReportCycleTypeSchema)
    .min(1)
    .max(RECURRING_REPORT_CYCLE_TYPES.length)
    .refine((values) => new Set(values).size === values.length, {
      message: 'cycleTypes must be distinct',
    }),
  skipExisting: z.boolean().default(true),
  dryRun: z.boolean().default(false),
});

export type GenerateReportPeriodsRequest = z.infer<
  typeof generateReportPeriodsRequestSchema
>;

export const reportPeriodSkipReasonSchema = z.enum([
  'date_range',
  'start_date',
  'name',
]);

export type ReportPeriodSkipReason = z.infer<
  typeof reportPeriodSkipReasonSchema
>;

export const plannedReportPeriodSchema = z.strictObject({
  name: z.string().min(1),
  cycleType: recurringReportCycleTypeSchema,
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  submissionDeadline: z.iso.datetime({ offset: true }),
  outcome: z.enum(['create', 'skip_existing']),
  skipReason: reportPeriodSkipReasonSchema.nullable(),
  conflictWithId: z.number().int().positive().nullable(),
});

export type PlannedReportPeriod = z.infer<typeof plannedReportPeriodSchema>;

export const generateReportPeriodsResponseSchema = z.strictObject({
  created: z.array(reportPeriodSchema),
  planned: z.array(plannedReportPeriodSchema),
});

export type GenerateReportPeriodsResponse = z.infer<
  typeof generateReportPeriodsResponseSchema
>;

export const archiveReportPeriodRequestSchema = z.strictObject({
  reason: z.string().trim().max(500).optional(),
});

export type ArchiveReportPeriodRequest = z.infer<
  typeof archiveReportPeriodRequestSchema
>;

type AnnualPeriodConfig = {
  periodsPerYear: number;
  periodName: (index: number) => string;
};

const ANNUAL_PERIOD_CONFIG: Record<
  RecurringReportCycleType,
  AnnualPeriodConfig
> = {
  monthly: {
    periodsPerYear: 12,
    periodName: (index) => `Tháng ${String(index).padStart(2, '0')}`,
  },
  bimonthly: {
    periodsPerYear: 6,
    periodName: (index) => `Đợt ${index} (2 tháng)`,
  },
  quarterly: { periodsPerYear: 4, periodName: (index) => `Quý ${index}` },
  every_4_months: {
    periodsPerYear: 3,
    periodName: (index) => `Đợt ${index} (4 tháng)`,
  },
  biannual: {
    periodsPerYear: 2,
    periodName: (index) => `Bán niên ${index}`,
  },
  annual: { periodsPerYear: 1, periodName: () => 'Cả năm' },
};

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export type AnnualReportPeriodPlan = {
  name: string;
  cycleType: RecurringReportCycleType;
  startDate: string;
  endDate: string;
};

/** Splits a calendar year into equal month ranges for each cycle type. */
export function buildAnnualReportPeriods(
  year: number,
  cycleTypes: readonly RecurringReportCycleType[],
): AnnualReportPeriodPlan[] {
  return cycleTypes.flatMap((cycleType) => {
    const config = ANNUAL_PERIOD_CONFIG[cycleType];
    const monthsPerPeriod = 12 / config.periodsPerYear;

    return Array.from({ length: config.periodsPerYear }, (_, offset) => {
      const index = offset + 1;
      const startMonth = offset * monthsPerPeriod + 1;
      const endMonth = startMonth + monthsPerPeriod - 1;

      return {
        name: `Năm ${year} - ${config.periodName(index)}`,
        cycleType,
        startDate: toIsoDate(year, startMonth, 1),
        endDate: toIsoDate(year, endMonth, lastDayOfMonth(year, endMonth)),
      };
    });
  });
}
