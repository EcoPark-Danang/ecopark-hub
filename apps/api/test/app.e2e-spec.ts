import { createApp } from '../src/app.js';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('API liveness and documentation', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  it('returns a liveness response without database access', async () => {
    const response = await request(app.getHttpServer()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('publishes the health route in the Swagger document', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs-json');

    expect(response.status).toBe(200);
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
