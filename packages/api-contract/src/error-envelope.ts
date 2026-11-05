import { errorCodeSchema } from './error-catalog.js';
import { z } from 'zod';

export const errorIssueSchema = z.object({
  path: z.string(),
  message: z.string(),
});

export type ErrorIssue = z.infer<typeof errorIssueSchema>;

export const errorDetailsSchema = z
  .object({
    issues: z.array(errorIssueSchema).optional(),
    retryAfterSeconds: z.number().int().nonnegative().optional(),
    timeoutMs: z.number().int().positive().optional(),
  })
  .catchall(z.unknown());

export type ErrorDetails = z.infer<typeof errorDetailsSchema>;

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string().min(1),
    details: errorDetailsSchema.optional(),
  }),
});

export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;
