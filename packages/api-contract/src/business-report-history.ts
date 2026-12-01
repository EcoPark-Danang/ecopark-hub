import {
  reportHistoryListDataSchema,
  reportHistoryListResponseSchema,
  reportHistoryQuerySchema,
} from './report-history.js';
import type { z } from 'zod';

export const businessReportHistoryQuerySchema = reportHistoryQuerySchema.omit({
  businessId: true,
  hasNewComments: true,
});

export type BusinessReportHistoryQuery = z.output<
  typeof businessReportHistoryQuerySchema
>;

export const businessReportHistoryListDataSchema = reportHistoryListDataSchema;

export type BusinessReportHistoryListData = z.output<
  typeof businessReportHistoryListDataSchema
>;

export const businessReportHistoryListResponseSchema =
  reportHistoryListResponseSchema;

export type BusinessReportHistoryListResponse = z.output<
  typeof businessReportHistoryListResponseSchema
>;
