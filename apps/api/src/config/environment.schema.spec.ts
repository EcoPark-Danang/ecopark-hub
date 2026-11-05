import { describe, expect, it } from 'vitest';

import { environmentSchema } from './environment.schema.js';

const baseEnvironment = {
  DATABASE_URL: 'postgresql://localhost/ecopark',
};

describe('environmentSchema', () => {
  it('rejects the development fallback secret in production', () => {
    expect(() =>
      environmentSchema.parse({
        ...baseEnvironment,
        NODE_ENV: 'production',
        MAIL_TRANSPORT: 'resend',
      }),
    ).toThrow(/AUTH_ACCESS_SECRET/);
  });

  it('accepts an explicitly configured production secret', () => {
    expect(
      environmentSchema.parse({
        ...baseEnvironment,
        NODE_ENV: 'production',
        AUTH_ACCESS_SECRET: 'a'.repeat(32),
        AUTH_REFRESH_SECRET: 'b'.repeat(32),
        MAIL_TRANSPORT: 'resend',
        RESEND_API_KEY: 're_test_key',
        RESEND_FROM: 'no-reply@ecopark.example',
      }).AUTH_ACCESS_SECRET,
    ).toBe('a'.repeat(32));
  });

  it('defaults local environments to the in-memory transport', () => {
    expect(environmentSchema.parse(baseEnvironment).MAIL_TRANSPORT).toBe(
      'in-memory',
    );
  });

  it('defaults observability to a local noop provider', () => {
    expect(environmentSchema.parse(baseEnvironment)).toMatchObject({
      OBSERVABILITY_PROVIDER: 'none',
    });
  });

  it('defaults logger configuration to local development values', () => {
    expect(environmentSchema.parse(baseEnvironment)).toMatchObject({
      LOGGER_LEVEL: 'info',
      LOGGER_SERVICE_NAME: 'ecopark-hub-api',
      LOGGER_SERVICE_VERSION: 'development',
    });
  });

  it('rejects unsupported future providers', () => {
    expect(() =>
      environmentSchema.parse({
        ...baseEnvironment,
        OBSERVABILITY_PROVIDER: 'unknown',
      }),
    ).toThrow(/OBSERVABILITY_PROVIDER/);
  });

  it('defaults invitation links to 240 hours', () => {
    expect(
      environmentSchema.parse(baseEnvironment).INVITATION_EXPIRY_HOURS,
    ).toBe(240);
  });

  it('rejects live transport without a Resend API key or verified sender', () => {
    expect(() =>
      environmentSchema.parse({
        ...baseEnvironment,
        MAIL_TRANSPORT: 'resend',
      }),
    ).toThrow(/RESEND_API_KEY/);

    expect(() =>
      environmentSchema.parse({
        ...baseEnvironment,
        NODE_ENV: 'production',
        MAIL_TRANSPORT: 'resend',
        RESEND_API_KEY: 're_test_key',
      }),
    ).toThrow(/RESEND_FROM/);
  });
});
