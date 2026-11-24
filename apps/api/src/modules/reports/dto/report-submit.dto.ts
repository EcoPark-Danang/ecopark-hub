import { z } from 'zod';

const reportSubmitBodySchema = z.strictObject({
  confirmation: z.literal(true),
});

export type ReportSubmitBodyDto = z.infer<typeof reportSubmitBodySchema>;

export type ReportSubmitCommand = {
  reportId: number;
  expectedVersion: number;
  confirmation: true;
};

export function parseReportSubmitBody(body: unknown): ReportSubmitBodyDto {
  return reportSubmitBodySchema.parse(body);
}
