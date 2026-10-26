import 'server-only';
import { z } from 'zod';

const serverEnvSchema = z.object({
  API_INTERNAL_URL: z.url().default('http://localhost:3000/api'),
  NEXT_PUBLIC_USE_MOCK_API: z.enum(['true', 'false']).default('false'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    NEXT_PUBLIC_USE_MOCK_API: process.env.NEXT_PUBLIC_USE_MOCK_API,
  });

  if (!parsed.success) {
    throw new Error('Invalid server environment configuration');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.API_INTERNAL_URL) {
    throw new Error('API_INTERNAL_URL is required in production');
  }

  return parsed.data;
}

export function isMockApiEnabled(): boolean {
  return getServerEnv().NEXT_PUBLIC_USE_MOCK_API === 'true';
}
