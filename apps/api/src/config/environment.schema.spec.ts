import { describe, expect, it } from 'vitest';

import { environmentSchema } from './environment.schema.js';

const baseEnvironment = {
  DATABASE_URL: 'postgresql://localhost/ecopark',
};

const productionEnvironment = {
  ...baseEnvironment,
  NODE_ENV: 'production',
  AUTH_ACCESS_SECRET: 'a'.repeat(32),
  AUTH_REFRESH_SECRET: 'b'.repeat(32),
  MAIL_TRANSPORT: 'resend',
  RESEND_API_KEY: 're_test_key',
  RESEND_FROM: 'no-reply@ecopark.example',
  WEB_ORIGIN: 'https://app.ecopark.example',
  LOGGER_PRETTY: 'false',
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
        WEB_ORIGIN: 'https://app.ecopark.example',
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

  it('defaults trust proxy to zero', () => {
    expect(environmentSchema.parse(baseEnvironment).TRUST_PROXY).toBe(0);
  });

  it('parses an explicit trust proxy hop count', () => {
    expect(
      environmentSchema.parse({ ...baseEnvironment, TRUST_PROXY: '1' })
        .TRUST_PROXY,
    ).toBe(1);
    expect(
      environmentSchema.parse({ ...baseEnvironment, TRUST_PROXY: '0' })
        .TRUST_PROXY,
    ).toBe(0);
  });

  it.each(['-1', '1.5', 'not-a-number'])(
    'rejects invalid trust proxy value %s',
    (value) => {
      expect(() =>
        environmentSchema.parse({ ...baseEnvironment, TRUST_PROXY: value }),
      ).toThrow(/TRUST_PROXY/);
    },
  );

  it('rejects the local web origin fallback in production', () => {
    expect(() =>
      environmentSchema.parse({
        ...productionEnvironment,
        WEB_ORIGIN: 'http://localhost:3001',
      }),
    ).toThrow(/WEB_ORIGIN/);
  });

  it('rejects pretty logging in production', () => {
    expect(() =>
      environmentSchema.parse({
        ...productionEnvironment,
        LOGGER_PRETTY: 'true',
      }),
    ).toThrow(/LOGGER_PRETTY/);
  });

  it('accepts explicit production security configuration', () => {
    expect(
      environmentSchema.parse({
        ...productionEnvironment,
        TRUST_PROXY: '1',
      }),
    ).toMatchObject({
      WEB_ORIGIN: 'https://app.ecopark.example',
      LOGGER_PRETTY: 'false',
      TRUST_PROXY: 1,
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
