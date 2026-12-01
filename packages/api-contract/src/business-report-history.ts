import {
  reportHistoryListDataSchema,
  reportHistoryListResponseSchema,
  reportHistoryQuerySchema,
} from './report-history.js';

export const businessReportHistoryQuerySchema = reportHistoryQuerySchema.omit({
  businessId: true,
  hasNewComments: true,
});

export type BusinessReportHistoryQuery =
  (typeof businessReportHistoryQuerySchema)['_output'];

export const businessReportHistoryListDataSchema = reportHistoryListDataSchema;

export type BusinessReportHistoryListData =
  (typeof businessReportHistoryListDataSchema)['_output'];

export const businessReportHistoryListResponseSchema =
  reportHistoryListResponseSchema;

export type BusinessReportHistoryListResponse =
  (typeof businessReportHistoryListResponseSchema)['_output'];
