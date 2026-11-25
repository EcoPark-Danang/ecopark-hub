import { z } from 'zod';

const reportReopenBodySchema = z.strictObject({
  reason: z.string().trim().min(1).max(1000),
});

export type ReportReopenBodyDto = z.infer<typeof reportReopenBodySchema>;

export type ReportReopenCommand = {
  reportId: number;
  expectedVersion: number;
  reason: string;
};

export function parseReportReopenBody(body: unknown): ReportReopenBodyDto {
  return reportReopenBodySchema.parse(body);
}
