import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('production API bootstrap security policy', () => {
  let app: INestApplication<App>;
  const environmentKeys = [
    'NODE_ENV',
    'DATABASE_URL',
    'WEB_ORIGIN',
    'AUTH_ACCESS_SECRET',
    'AUTH_REFRESH_SECRET',
    'AUTH_ACCESS_TTL_SECONDS',
    'AUTH_REFRESH_TTL_SECONDS',
    'AUTH_LOCKOUT_MINUTES',
    'INVITATION_EXPIRY_HOURS',
    'MAIL_TRANSPORT',
    'RESEND_API_KEY',
    'RESEND_FROM',
    'LOGGER_LEVEL',
    'LOGGER_PRETTY',
    'LOGGER_SERVICE_NAME',
    'LOGGER_SERVICE_VERSION',
    'OBSERVABILITY_PROVIDER',
    'TRUST_PROXY',
  ] as const;
  const previousEnvironment = new Map<string, string | undefined>();

  beforeAll(async () => {
    for (const key of environmentKeys) {
      previousEnvironment.set(key, process.env[key]);
    }
    Object.assign(process.env, {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://localhost/ecopark',
      WEB_ORIGIN: 'https://app.ecopark.example',
      AUTH_ACCESS_SECRET: 'a'.repeat(32),
      AUTH_REFRESH_SECRET: 'b'.repeat(32),
      AUTH_ACCESS_TTL_SECONDS: '900',
      AUTH_REFRESH_TTL_SECONDS: '2592000',
      AUTH_LOCKOUT_MINUTES: '15',
      INVITATION_EXPIRY_HOURS: '240',
      MAIL_TRANSPORT: 'resend',
      RESEND_API_KEY: 're_test_key',
      RESEND_FROM: 'no-reply@ecopark.example',
      LOGGER_LEVEL: 'info',
      LOGGER_PRETTY: 'false',
      LOGGER_SERVICE_NAME: 'ecopark-hub-api',
      LOGGER_SERVICE_VERSION: 'test',
      OBSERVABILITY_PROVIDER: 'none',
      TRUST_PROXY: '1',
    });

    const { createApp } = await import('../src/app.js');
    app = await createApp();
    await app.init();
  }, 60_000);

  it('keeps liveness available with baseline Helmet headers', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('does not expose Swagger JSON in production', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');

    expect(response.status).toBe(404);
  });

  it('does not expose Swagger UI in production', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs');

    expect(response.status).toBe(404);
  });

  it('configures the explicit trusted proxy hop count', () => {
    const expressApp = app.getHttpAdapter().getInstance() as {
      get(name: string): unknown;
    };

    expect(expressApp.get('trust proxy')).toBe(1);
  });

  afterAll(async () => {
    await app?.close();
    for (const key of environmentKeys) {
      const value = previousEnvironment.get(key);
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });
});
