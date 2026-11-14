import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  API_INTERNAL_URL: z.url().default('http://localhost:3000/api'),
  WEB_ORIGIN: z.url().default('http://localhost:3001'),
  NEXT_PUBLIC_USE_MOCK_API: z.enum(['true', 'false']).default('false'),
  AUTH_ACCESS_COOKIE_MAX_AGE: z.coerce.number().int().positive().default(900),
  AUTH_REFRESH_COOKIE_MAX_AGE: z.coerce
    .number()
    .int()
    .positive()
    .default(604800),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    WEB_ORIGIN: process.env.WEB_ORIGIN,
    NEXT_PUBLIC_USE_MOCK_API: process.env.NEXT_PUBLIC_USE_MOCK_API,
    AUTH_ACCESS_COOKIE_MAX_AGE: process.env.AUTH_ACCESS_COOKIE_MAX_AGE,
    AUTH_REFRESH_COOKIE_MAX_AGE: process.env.AUTH_REFRESH_COOKIE_MAX_AGE,
  });

  if (!parsed.success) {
    throw new Error('Invalid server environment configuration');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.API_INTERNAL_URL) {
    throw new Error('API_INTERNAL_URL is required in production');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.WEB_ORIGIN) {
    throw new Error('WEB_ORIGIN is required in production');
  }

  return parsed.data;
}

export function isMockApiEnabled(): boolean {
  return getServerEnv().NEXT_PUBLIC_USE_MOCK_API === 'true';
}
