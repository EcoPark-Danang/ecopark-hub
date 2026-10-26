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

  it('serves the Swagger UI', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
  });

  afterAll(async () => {
    await app.close();
  });
});
