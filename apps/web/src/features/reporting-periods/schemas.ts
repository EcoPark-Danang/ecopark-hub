import { z } from 'zod';

import { reportCycleTypeSchema } from '@ecopark-hub/api-contract';

const isoDateSchema = (requiredMessage: string) =>
  z.iso.date({ error: requiredMessage });

const nameSchema = z
  .string()
  .trim()
  .min(3, 'Tên kỳ báo cáo phải có ít nhất 3 ký tự.')
  .max(100, 'Tên kỳ báo cáo tối đa 100 ký tự.');

const DEADLINE_BEFORE_END = 'Hạn nộp phải sau hoặc bằng ngày kết thúc.';
const END_BEFORE_START = 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.';

export const createReportingPeriodInputSchema = z
  .object({
    name: nameSchema,
    cycleType: reportCycleTypeSchema,
    startDate: isoDateSchema('Vui lòng chọn ngày bắt đầu.'),
    endDate: isoDateSchema('Vui lòng chọn ngày kết thúc.'),
    submissionDeadlineDate: isoDateSchema('Hạn nộp không hợp lệ.').optional(),
  })
  .refine((input) => input.endDate >= input.startDate, {
    path: ['endDate'],
    error: END_BEFORE_START,
  })
  .refine(
    (input) =>
      input.submissionDeadlineDate === undefined ||
      input.submissionDeadlineDate >= input.endDate,
    { path: ['submissionDeadlineDate'], error: DEADLINE_BEFORE_END },
  );

export type CreateReportingPeriodInput = z.infer<
  typeof createReportingPeriodInputSchema
>;

/** Form values for the edit dialog; all fields are required strings. */
export const editReportingPeriodFormSchema = z
  .object({
    name: nameSchema,
    startDate: isoDateSchema('Vui lòng chọn ngày bắt đầu.'),
    endDate: isoDateSchema('Vui lòng chọn ngày kết thúc.'),
    submissionDeadlineDate: isoDateSchema('Vui lòng chọn hạn nộp.'),
  })
  .refine((input) => input.endDate >= input.startDate, {
    path: ['endDate'],
    error: END_BEFORE_START,
  })
  .refine((input) => input.submissionDeadlineDate >= input.endDate, {
    path: ['submissionDeadlineDate'],
    error: DEADLINE_BEFORE_END,
  });

export type EditReportingPeriodFormValues = z.infer<
  typeof editReportingPeriodFormSchema
>;

export const ARCHIVE_REASON_MAX_LENGTH = 500;
