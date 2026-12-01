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
    expect(response.headers['x-request-id']).toEqual(expect.any(String));
  });

  it('includes baseline Helmet security headers', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('compresses large responses when the client accepts gzip', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .set('Accept-Encoding', 'gzip');

    expect(response.status).toBe(200);
    expect(response.headers['content-encoding']).toBe('gzip');
    expect(response.headers.vary).toContain('Accept-Encoding');
  });

  it('preserves a safe incoming request ID', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .set('x-request-id', 'e2e-request-123');

    expect(response.status).toBe(200);
    expect(response.headers['x-request-id']).toBe('e2e-request-123');
  });

  it('generates a request ID when the header is absent', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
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

  it('documents the business detail response contract', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const paths = response.body.paths as Record<
      string,
      Record<string, { responses?: Record<string, unknown> }>
    >;

    expect(
      paths['/api/businesses/{id}']?.get?.responses?.['200'],
    ).toMatchObject({
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/BusinessDetailResponseDto' },
        },
      },
    });
  });

  it('documents the business-scoped report history response contract', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const operation =
      response.body.paths['/api/businesses/{businessId}/report-history']?.get;

    expect(operation?.responses?.['200']).toMatchObject({
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ReportHistoryResponseDto' },
        },
      },
    });
    expect(operation?.security).toContainEqual({ accessToken: [] });
  });

  it('documents the business overview response and bearer security', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const operation = response.body.paths['/api/businesses/{id}/overview']?.get;

    expect(operation?.responses?.['200']).toMatchObject({
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/BusinessOverviewResponseDto' },
        },
      },
    });
    expect(operation?.security).toContainEqual({ accessToken: [] });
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
      ['/api/businesses/{id}', 'patch'],
      ['/api/users', 'post'],
      ['/api/users/{id}', 'patch'],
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
      ['/api/businesses/{id}', 'get'],
      ['/api/businesses/{businessId}/report-history', 'get'],
      ['/api/businesses/{id}/invitation', 'post'],
      ['/api/profile', 'get'],
      ['/api/users', 'get'],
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

  it('documents optional collection filters and pagination parameters', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const paths = response.body.paths as Record<
      string,
      Record<
        string,
        { parameters?: Array<{ name: string; required?: boolean }> }
      >
    >;

    for (const path of ['/api/businesses', '/api/users']) {
      const parameters = paths[path]?.get?.parameters ?? [];
      expect(parameters.length, `GET ${path} parameters`).toBeGreaterThan(0);
      expect(
        parameters.every((parameter) => parameter.required !== true),
        `GET ${path} filters should be optional`,
      ).toBe(true);
    }
  });

  it('keeps business operating-status Swagger metadata aligned with its domain values', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const schemas = response.body.components.schemas as Record<
      string,
      { properties?: Record<string, { enum?: string[] }> }
    >;
    expect(
      schemas.CreateBusinessRequestDto?.properties?.operatingStatus?.enum,
    ).toEqual(['active', 'temporarily_closed', 'closed']);
    expect(
      schemas.UpdateBusinessRequestDto?.properties?.operatingStatus?.enum,
    ).toEqual(['active', 'temporarily_closed', 'closed']);
  });

  it('documents canonical error responses for auth boundaries', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');
    const paths = response.body.paths as Record<
      string,
      Record<string, { responses?: Record<string, unknown> }>
    >;

    expect(paths['/api/auth/login']?.post?.responses?.['400']).toBeDefined();
    expect(paths['/api/auth/login']?.post?.responses?.['401']).toBeDefined();
    expect(paths['/api/auth/refresh']?.post?.responses?.['401']).toBeDefined();
    expect(
      paths['/api/auth/activation']?.post?.responses?.['400'],
    ).toBeDefined();
    expect(paths['/api/auth/logout']?.post?.responses?.['401']).toBeDefined();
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
