import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/app.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { BusinessesRepository } from '../src/modules/businesses/businesses.repository.js';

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
    const seedAdminEmail = (
      process.env.SEED_ADMIN_EMAIL ?? 'admin@ecopark.local'
    ).toLowerCase();
    const [cycleTypes, zones, options, seedAdmins] = await Promise.all([
      prisma.reportCycleType.count(),
      prisma.industrialZone.count(),
      prisma.optionList.count(),
      prisma.user.count({
        where: {
          email: seedAdminEmail,
          role: 'admin',
          status: 'active',
          deletedAt: null,
        },
      }),
    ]);

    expect(cycleTypes).toBe(5);
    expect(zones).toBe(2);
    expect(options).toBeGreaterThan(0);
    expect(seedAdmins).toBe(1);
  });

  it('allows the seeded admin to log in with the configured password', async () => {
    const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@ecopark.local';
    const password = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-in-local';

    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ type: 'staff', email, password });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      user: { email: email.toLowerCase(), role: 'admin', status: 'active' },
    });
  });

  it('serves protected endpoints after login without explicit pagination', async () => {
    const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@ecopark.local';
    const password = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-in-local';
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ type: 'staff', email, password });
    const accessToken = login.body.data.accessToken as string;

    for (const path of [
      '/api/auth/me',
      '/api/profile',
      '/api/businesses',
      '/api/users',
    ]) {
      const response = await request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status, path).toBe(200);
      expect(response.body.error, path).toBeUndefined();
    }
  });

  it('returns the standard validation contract for invalid query and body input', async () => {
    const invalidLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ type: 'staff', email: 'not-an-email', password: '' });
    expect(invalidLogin.status).toBe(400);
    expect(invalidLogin.body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        details: { issues: expect.any(Array) },
      },
    });

    const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@ecopark.local';
    const password = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-in-local';
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ type: 'staff', email, password });
    const accessToken = login.body.data.accessToken as string;

    for (const path of ['/api/users?page=0', '/api/businesses?limit=101']) {
      const response = await request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(response.status, path).toBe(400);
      expect(response.body.error.code, path).toBe('VALIDATION_ERROR');
    }
  });

  it('rejects an active user without a password hash', async () => {
    const email = `active-check-${randomUUID()}@ecopark.local`;

    await expect(
      prisma().$executeRaw`
        INSERT INTO users (email, password_hash, full_name, role, status, updated_at)
        VALUES (${email}, NULL, 'Invalid Active User', 'viewer'::user_role, 'active'::user_status, NOW())
      `,
    ).rejects.toBeDefined();
  });

  it('allows one open account token per user and purpose', async () => {
    const email = `token-check-${randomUUID()}@ecopark.local`;
    const tokenHashOne = randomUUID().replaceAll('-', '').padEnd(64, '0');
    const tokenHashTwo = randomUUID().replaceAll('-', '').padEnd(64, '1');
    const users = await prisma().$queryRaw<Array<{ id: number }>>`
      INSERT INTO users (email, password_hash, full_name, role, status, updated_at)
      VALUES (${email}, NULL, 'Token User', 'business'::user_role, 'invited'::user_status, NOW())
      RETURNING id
    `;
    const userId = users[0]?.id;

    if (!userId) {
      throw new Error('The token test user was not created.');
    }

    try {
      await prisma().$executeRaw`
        INSERT INTO account_tokens (user_id, purpose, token_hash, expires_at)
        VALUES (${userId}, 'activation'::account_token_purpose, ${tokenHashOne}, NOW() + INTERVAL '240 hours')
      `;

      await expect(
        prisma().$executeRaw`
          INSERT INTO account_tokens (user_id, purpose, token_hash, expires_at)
          VALUES (${userId}, 'activation'::account_token_purpose, ${tokenHashTwo}, NOW() + INTERVAL '240 hours')
        `,
      ).rejects.toBeDefined();
    } finally {
      await prisma()
        .$executeRaw`DELETE FROM account_tokens WHERE user_id = ${userId}`;
      await prisma().$executeRaw`DELETE FROM users WHERE id = ${userId}`;
    }
  });

  it('allows shared business emails but rejects duplicate internal emails', async () => {
    const sharedEmail = `shared-${randomUUID()}@ecopark.local`;
    const internalEmail = `internal-${randomUUID()}@ecopark.local`;

    try {
      await prisma().$executeRaw`
        INSERT INTO users (email, password_hash, full_name, role, status, updated_at)
        VALUES
          (${sharedEmail}, NULL, 'Business One', 'business'::user_role, 'invited'::user_status, NOW()),
          (${sharedEmail}, NULL, 'Business Two', 'business'::user_role, 'invited'::user_status, NOW())
      `;

      await prisma().$executeRaw`
        INSERT INTO users (email, password_hash, full_name, role, status, updated_at)
        VALUES (${internalEmail}, 'hash', 'Internal One', 'viewer'::user_role, 'active'::user_status, NOW())
      `;

      await expect(
        prisma().$executeRaw`
          INSERT INTO users (email, password_hash, full_name, role, status, updated_at)
          VALUES (${internalEmail}, 'hash', 'Internal Two', 'officer'::user_role, 'active'::user_status, NOW())
        `,
      ).rejects.toBeDefined();
    } finally {
      await prisma().$executeRaw`
        DELETE FROM users WHERE email IN (${sharedEmail}, ${internalEmail})
      `;
    }
  });

  it('persists email outbox idempotency and delivery state transitions', async () => {
    const idempotencyKey = `integration:${randomUUID()}`;
    const created = await prisma().emailOutbox.create({
      data: {
        idempotencyKey,
        recipient: 'integration@example.com',
        sender: 'onboarding@resend.dev',
        subject: 'Integration test',
        textBody: 'Integration test',
        htmlBody: '<p>Integration test</p>',
      },
    });

    try {
      await expect(
        prisma().emailOutbox.create({
          data: {
            idempotencyKey,
            recipient: 'integration@example.com',
            sender: 'onboarding@resend.dev',
            subject: 'Duplicate',
            textBody: 'Duplicate',
            htmlBody: '<p>Duplicate</p>',
          },
        }),
      ).rejects.toBeDefined();

      const claimed = await prisma().emailOutbox.updateMany({
        where: { id: created.id, status: 'pending' },
        data: { status: 'processing', attempts: { increment: 1 } },
      });
      expect(claimed.count).toBe(1);

      await prisma().emailOutbox.update({
        where: { id: created.id },
        data: {
          status: 'sent',
          providerMessageId: 're_integration',
          sentAt: new Date(),
        },
      });

      await expect(
        prisma().emailOutbox.findUnique({ where: { id: created.id } }),
      ).resolves.toMatchObject({
        status: 'sent',
        attempts: 1,
        providerMessageId: 're_integration',
      });
    } finally {
      await prisma().emailOutbox.delete({ where: { id: created.id } });
    }
  });

  it('rolls back a business when the audit write fails', async () => {
    const taxCode = `9${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const audit = {
      recordInTransaction: vi
        .fn()
        .mockRejectedValue(new Error('audit write failed')),
    };
    const repository = new BusinessesRepository(prisma(), audit as never);

    await expect(
      repository.createWithAudit(
        {
          name: 'Transaction Rollback Business',
          taxCode,
          zoneId: 1,
          operatingStatus: 'active',
        },
        {
          actorId: 1,
          action: 'business.created',
          entityType: 'business',
        },
      ),
    ).rejects.toThrow('audit write failed');

    await expect(prisma().business.count({ where: { taxCode } })).resolves.toBe(
      0,
    );
  });

  function prisma(): PrismaService {
    return app.get(PrismaService);
  }

  afterAll(async () => {
    await app.close();
  });
});
