import { z } from 'zod';

const isoDateSchema = (requiredMessage: string) =>
  z.iso.date({ error: requiredMessage });

export const reportingCycleTypeSchema = z.enum([
  'annual',
  'semiannual',
  'fourMonthly',
  'quarterly',
  'bimonthly',
  'monthly',
  'supplementary',
]);

export const createReportingPeriodInputSchema = z
  .object({
    name: z.string().trim().min(3, 'Tên kỳ báo cáo phải có ít nhất 3 ký tự.'),
    cycleType: reportingCycleTypeSchema,
    startDate: isoDateSchema('Vui lòng chọn ngày bắt đầu.'),
    endDate: isoDateSchema('Vui lòng chọn ngày kết thúc.'),
  })
  .refine((input) => input.endDate >= input.startDate, {
    path: ['endDate'],
    error: 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.',
  });

export type CreateReportingPeriodInput = z.infer<
  typeof createReportingPeriodInputSchema
>;
