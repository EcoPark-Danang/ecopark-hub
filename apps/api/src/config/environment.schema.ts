import { z } from 'zod';

// @TODO
const MOCK_AUTH_ACCESS_SECRET = 'mock-auth-access-secret-change-me-32';
const MOCK_AUTH_REFRESH_SECRET = 'mock-auth-refresh-secret-change-me-32';
const MOCK_WEB_ORIGIN = 'http://localhost:3001';

export const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    DATABASE_URL: z.string().min(1),
    WEB_ORIGIN: z.url().default(MOCK_WEB_ORIGIN),
    AUTH_ACCESS_SECRET: z.string().min(32).default(MOCK_AUTH_ACCESS_SECRET),
    AUTH_REFRESH_SECRET: z.string().min(32).default(MOCK_AUTH_REFRESH_SECRET),
    AUTH_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    AUTH_REFRESH_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(2_592_000),
    AUTH_LOCKOUT_MINUTES: z.coerce.number().int().positive().default(15),
    INVITATION_EXPIRY_HOURS: z.coerce.number().int().positive().default(240),
    MAIL_TRANSPORT: z.enum(['in-memory', 'resend']).default('in-memory'),
    RESEND_API_KEY: z.string().min(1).optional(),
    RESEND_FROM: z.email().default('onboarding@resend.dev'),
    LOGGER_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
      .default('info'),
    LOGGER_PRETTY: z.enum(['true', 'false']).optional(),
    LOGGER_SERVICE_NAME: z.string().min(1).default('ecopark-hub-api'),
    LOGGER_SERVICE_VERSION: z.string().min(1).default('development'),
    OBSERVABILITY_PROVIDER: z.literal('none').default('none'),
  })
  .superRefine((environment, context) => {
    if (
      environment.NODE_ENV === 'production' &&
      environment.AUTH_ACCESS_SECRET === MOCK_AUTH_ACCESS_SECRET
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_ACCESS_SECRET'],
        message:
          'AUTH_ACCESS_SECRET must be explicitly configured in production',
      });
    }
    if (
      environment.NODE_ENV === 'production' &&
      environment.AUTH_REFRESH_SECRET === MOCK_AUTH_REFRESH_SECRET
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_REFRESH_SECRET'],
        message:
          'AUTH_REFRESH_SECRET must be explicitly configured in production',
      });
    }
    if (
      environment.NODE_ENV === 'production' &&
      environment.WEB_ORIGIN === MOCK_WEB_ORIGIN
    ) {
      context.addIssue({
        code: 'custom',
        path: ['WEB_ORIGIN'],
        message: 'WEB_ORIGIN must be explicitly configured in production',
      });
    }
    if (
      environment.NODE_ENV === 'production' &&
      environment.LOGGER_PRETTY === 'true'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['LOGGER_PRETTY'],
        message: 'LOGGER_PRETTY must be false or unset in production',
      });
    }
    if (
      environment.NODE_ENV === 'production' &&
      environment.MAIL_TRANSPORT !== 'resend'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['MAIL_TRANSPORT'],
        message: 'MAIL_TRANSPORT must be resend in production',
      });
    }
    if (
      environment.MAIL_TRANSPORT === 'resend' &&
      !environment.RESEND_API_KEY
    ) {
      context.addIssue({
        code: 'custom',
        path: ['RESEND_API_KEY'],
        message: 'RESEND_API_KEY must be configured in production',
      });
    }
    if (
      environment.NODE_ENV === 'production' &&
      environment.MAIL_TRANSPORT === 'resend' &&
      environment.RESEND_FROM === 'onboarding@resend.dev'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['RESEND_FROM'],
        message: 'RESEND_FROM must use a verified production sender',
      });
    }
  });
