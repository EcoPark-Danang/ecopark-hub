import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    API_INTERNAL_URL: z.url().default('http://localhost:3000/api'),
    WEB_ORIGIN: z.url().default('http://localhost:3001'),
    NEXT_PUBLIC_USE_MOCK_API: z.enum(['true', 'false']).default('false'),
    AUTH_ACCESS_COOKIE_MAX_AGE: z.coerce.number().int().positive().default(900),
    AUTH_REFRESH_COOKIE_MAX_AGE: z.coerce
      .number()
      .int()
      .positive()
      .default(604800),
  })
  .superRefine((environment, context) => {
    if (
      environment.NODE_ENV === 'production' &&
      environment.AUTH_REFRESH_COOKIE_MAX_AGE <=
        environment.AUTH_ACCESS_COOKIE_MAX_AGE
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_REFRESH_COOKIE_MAX_AGE'],
        message:
          'AUTH_REFRESH_COOKIE_MAX_AGE must be greater than AUTH_ACCESS_COOKIE_MAX_AGE in production',
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    WEB_ORIGIN: process.env.WEB_ORIGIN,
    NEXT_PUBLIC_USE_MOCK_API: process.env.NEXT_PUBLIC_USE_MOCK_API,
    AUTH_ACCESS_COOKIE_MAX_AGE: process.env.AUTH_ACCESS_COOKIE_MAX_AGE,
    AUTH_REFRESH_COOKIE_MAX_AGE: process.env.AUTH_REFRESH_COOKIE_MAX_AGE,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid server environment configuration: ${details}`);
  }

  if (parsed.data.NODE_ENV === 'production' && !process.env.API_INTERNAL_URL) {
    throw new Error('API_INTERNAL_URL is required in production');
  }

  if (parsed.data.NODE_ENV === 'production' && !process.env.WEB_ORIGIN) {
    throw new Error('WEB_ORIGIN is required in production');
  }

  return parsed.data;
}

export function isMockApiEnabled(): boolean {
  return getServerEnv().NEXT_PUBLIC_USE_MOCK_API === 'true';
}
