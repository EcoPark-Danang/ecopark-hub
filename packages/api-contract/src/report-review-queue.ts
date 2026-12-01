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

export const reportReviewQueueQuerySchema = z.strictObject({
  page: queryIntegerSchema(1).default(1),
  limit: queryIntegerSchema(1, 100).default(20),
  search: z.string().trim().optional(),
  businessId: queryIntegerSchema(1).optional(),
  submittedFrom: z.iso.datetime({ offset: true }).optional(),
  submittedTo: z.iso.datetime({ offset: true }).optional(),
});

export type ReportReviewQueueQuery = z.infer<
  typeof reportReviewQueueQuerySchema
>;

export const reportReviewQueuePersonSchema = z.strictObject({
  id: z.number().int().positive(),
  fullName: z.string().trim().min(1),
});

export type ReportReviewQueuePerson = z.infer<
  typeof reportReviewQueuePersonSchema
>;

export const reportReviewQueueItemSchema = z.strictObject({
  id: z.number().int().positive(),
  business: z.strictObject({
    id: z.number().int().positive(),
    name: z.string().trim().min(1),
    zone: z.strictObject({
      id: z.number().int().positive(),
      name: z.string().trim().min(1),
    }),
  }),
  period: z.strictObject({
    id: z.number().int().positive(),
    name: z.string().trim().min(1),
  }),
  createdBy: reportReviewQueuePersonSchema.nullable(),
  submittedBy: reportReviewQueuePersonSchema,
  submittedAt: z.iso.datetime({ offset: true }),
  status: z.literal('under_review'),
  version: z.number().int().positive(),
});

export type ReportReviewQueueItem = z.infer<typeof reportReviewQueueItemSchema>;

export const reportReviewQueueListDataSchema = z.strictObject({
  items: z.array(reportReviewQueueItemSchema),
});

export type ReportReviewQueueListData = z.infer<
  typeof reportReviewQueueListDataSchema
>;

export const reportReviewQueuePaginationSchema = z.strictObject({
  type: z.literal('offset'),
  page: z.number().int().min(1),
  limit: z.number().int().min(1).max(100),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type ReportReviewQueuePagination = z.infer<
  typeof reportReviewQueuePaginationSchema
>;

export const reportReviewQueueResponseSchema = z.strictObject({
  data: reportReviewQueueListDataSchema,
  meta: z.strictObject({
    pagination: reportReviewQueuePaginationSchema,
  }),
});

export type ReportReviewQueueResponse = z.infer<
  typeof reportReviewQueueResponseSchema
>;
