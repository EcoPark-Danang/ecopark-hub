import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';

describe('API database readiness and seed', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is required for the database test.');
    }

    app = await createApp();
    await app.init();
  });

  it('reports database readiness over HTTP', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/health/ready',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', database: 'up' } });
  });

  it('contains the reference data seeded after migration', async () => {
    const prisma = app.get(PrismaService);
    const [cycleTypes, zones, options, admins] = await Promise.all([
      prisma.reportCycleType.count(),
      prisma.industrialZone.count(),
      prisma.optionList.count(),
      prisma.user.count({ where: { role: 'admin', deletedAt: null } }),
    ]);

    expect(cycleTypes).toBe(5);
    expect(zones).toBe(2);
    expect(options).toBeGreaterThan(0);
    expect(admins).toBe(1);
  });

  afterAll(async () => {
    await app.close();
  });
});
