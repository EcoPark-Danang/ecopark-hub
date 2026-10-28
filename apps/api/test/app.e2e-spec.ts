import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import { describe, expect, it } from 'vitest';
import { afterAll, beforeAll } from 'vitest';

import { createApp } from '../src/app.js';

describe('API liveness, errors, and documentation', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  it('returns a liveness response in the standard envelope', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok' } });
  });

  it('returns a standard error envelope for unknown routes', async () => {
    const response = await request(app.getHttpServer()).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: expect.any(String),
      },
    });
  });

  it('publishes the health route in the Swagger document', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBeDefined();
    expect(response.body.data).toBeUndefined();
    expect(response.body.paths['/api/health']).toBeDefined();
  });

  it('documents request bodies for Auth and Businesses mutations', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const paths = response.body.paths as Record<
      string,
      Record<string, { requestBody?: unknown }>
    >;
    const operations = [
      ['/api/auth/login', 'post'],
      ['/api/auth/refresh', 'post'],
      ['/api/auth/logout', 'post'],
      ['/api/auth/activation', 'post'],
      ['/api/auth/password-reset/request', 'post'],
      ['/api/auth/password-reset', 'post'],
      ['/api/businesses', 'post'],
    ] as const;

    for (const [path, method] of operations) {
      expect(
        paths[path]?.[method]?.requestBody,
        `${method.toUpperCase()} ${path}`,
      ).toBeDefined();
    }
  });

  it('documents bearer security for session and protected business endpoints', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const paths = response.body.paths as Record<
      string,
      Record<string, { security?: Array<Record<string, unknown>> }>
    >;
    const operations = [
      ['/api/auth/logout', 'post'],
      ['/api/auth/me', 'get'],
      ['/api/businesses', 'post'],
      ['/api/businesses/{id}/invitation', 'post'],
    ] as const;

    expect(response.body.components.securitySchemes.accessToken).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
    for (const [path, method] of operations) {
      expect(
        paths[path]?.[method]?.security,
        `${method.toUpperCase()} ${path}`,
      ).toContainEqual({
        accessToken: [],
      });
    }
  });

  it('serves the Swagger UI', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
  });

  afterAll(async () => {
    await app.close();
  });
});
