import { z } from 'zod';

// @TODO
const MOCK_AUTH_ACCESS_SECRET = 'mock-auth-access-secret-change-me-32';
const MOCK_WEB_ORIGIN = 'http://localhost:3001';

export const environmentSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  WEB_ORIGIN: z.url().default(MOCK_WEB_ORIGIN),
  AUTH_ACCESS_SECRET: z.string().min(32).default(MOCK_AUTH_ACCESS_SECRET),
  AUTH_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  AUTH_REFRESH_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(2_592_000),
  AUTH_LOCKOUT_MINUTES: z.coerce.number().int().positive().default(15),
  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_FROM: z.email().default('no-reply@ecopark.local'),
});
