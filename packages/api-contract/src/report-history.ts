import { reportStatusSchema } from './reports.js';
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

const booleanQuerySchema = z.union([
  z.boolean(),
  z.enum(['true', 'false']).transform((value) => value === 'true'),
]);

export const reportHistoryQuerySchema = z.strictObject({
  page: queryIntegerSchema(1).default(1),
  limit: queryIntegerSchema(1, 100).default(20),
  status: reportStatusSchema.optional(),
  search: z.string().trim().optional(),
  hasNewComments: booleanQuerySchema.optional(),
  businessId: queryIntegerSchema(1).optional(),
});

export type ReportHistoryQuery = z.infer<typeof reportHistoryQuerySchema>;

export const reportHistoryPersonSchema = z.strictObject({
  id: z.number().int().positive(),
  fullName: z.string().trim().min(1),
});

export type ReportHistoryPerson = z.infer<typeof reportHistoryPersonSchema>;

export const reportHistoryListItemSchema = z.strictObject({
  id: z.number().int().positive(),
  reportCode: z.string().trim().min(1),
  business: z.strictObject({
    id: z.number().int().positive(),
    name: z.string().trim().min(1),
  }),
  period: z.strictObject({
    id: z.number().int().positive(),
    name: z.string().trim().min(1),
  }),
  submissionNumber: z.number().int().positive(),
  createdBy: reportHistoryPersonSchema.nullable(),
  submittedAt: z.string().nullable(),
  status: reportStatusSchema,
  review: z
    .strictObject({
      reviewer: reportHistoryPersonSchema.nullable(),
      reviewedAt: z.string().nullable(),
      note: z.string().nullable(),
    })
    .nullable(),
  newCommentCount: z.number().int().nonnegative(),
});

export type ReportHistoryListItem = z.infer<typeof reportHistoryListItemSchema>;

export const reportHistoryCountsSchema = z.strictObject({
  all: z.number().int().nonnegative(),
  draft: z.number().int().nonnegative(),
  under_review: z.number().int().nonnegative(),
  approved: z.number().int().nonnegative(),
  rejected: z.number().int().nonnegative(),
  overdue: z.number().int().nonnegative(),
});

export type ReportHistoryCounts = z.infer<typeof reportHistoryCountsSchema>;

export const reportHistoryListDataSchema = z.strictObject({
  items: z.array(reportHistoryListItemSchema),
  counts: reportHistoryCountsSchema,
});

export type ReportHistoryListData = z.infer<typeof reportHistoryListDataSchema>;

export const reportHistoryPaginationSchema = z.strictObject({
  type: z.literal('offset'),
  page: z.number().int().min(1),
  limit: z.number().int().min(1).max(100),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type ReportHistoryPagination = z.infer<
  typeof reportHistoryPaginationSchema
>;

const reportHistoryMetaSchema = z.strictObject({
  pagination: reportHistoryPaginationSchema,
});

export const reportHistoryListResponseSchema = z.strictObject({
  data: reportHistoryListDataSchema,
  meta: reportHistoryMetaSchema,
});

export type ReportHistoryListResponse = z.infer<
  typeof reportHistoryListResponseSchema
>;
