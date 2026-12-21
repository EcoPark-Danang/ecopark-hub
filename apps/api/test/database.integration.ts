import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/app.js';
import type {
  Prisma,
  ReportCycleCode,
} from '../src/generated/prisma/client.js';
import { AuditLogService } from '../src/infrastructure/audit/audit-log.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { AccountTokensRepository } from '../src/modules/account-tokens/account-tokens.repository.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import { BusinessesRepository } from '../src/modules/businesses/businesses.repository.js';
import { PortalRepository } from '../src/modules/portal/portal.repository.js';
import { ReportPeriodsMapper } from '../src/modules/report-periods/report-periods.mapper.js';
import { ReportPeriodsRepository } from '../src/modules/report-periods/report-periods.repository.js';
import { ReportPeriodsService } from '../src/modules/report-periods/report-periods.service.js';
import { ReportsRepository } from '../src/modules/reports/reports.repository.js';
import { lockBusinessRow } from '../src/shared/report-periods/cycle-change.js';
import { cycleScopeWhere } from '../src/shared/report-periods/cycle-lock.js';
import { reportCalendarDate } from '../src/shared/report-periods/period-rules.js';

describe('API database readiness and seed', () => {
  let app: INestApplication<App>;
  let loginRequestSequence = 0;

  const nextLoginClientIp = () => {
    loginRequestSequence += 1;
    return `198.51.100.${loginRequestSequence}`;
  };

  beforeAll(async () => {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is required for the database test.');
    }

    app = await createApp();
    app.getHttpAdapter().getInstance().set('trust proxy', true);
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
    const [cycleTypes, options, seedAdmins] = await Promise.all([
      prisma.reportCycleType.count(),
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

    expect(cycleTypes).toBe(7);
    const cycleRows = await prisma.reportCycleType.findMany({
      select: { code: true, monthCount: true },
    });
    expect(cycleRows).toEqual(
      expect.arrayContaining([
        { code: 'bimonthly', monthCount: 2 },
        { code: 'supplementary', monthCount: null },
      ]),
    );
    expect(options).toBeGreaterThan(0);
    expect(seedAdmins).toBe(1);
  });

  it('inserts the industrial zones without overwriting admin changes', async () => {
    const prisma = app.get(PrismaService);
    const codes = ['HK', 'HKMR', 'LC', 'HC', 'DN', 'DVTS', 'DNDN'];
    const migrationSql = await readFile(
      fileURLToPath(
        new URL(
          '../prisma/migrations/20261217090000_industrial_zone_rows/migration.sql',
          import.meta.url,
        ),
      ),
      'utf8',
    );
    const rollback = new Error('rollback');

    expect(
      await prisma.industrialZone.count({ where: { code: { in: codes } } }),
    ).toBe(codes.length);

    await expect(
      prisma.$transaction(async (transaction) => {
        // LC as the earlier seed script left it, HC as edited by an admin.
        await transaction.industrialZone.update({
          where: { code: 'LC' },
          data: {
            name: 'Khu công nghiệp Liên Chiểu',
            address: 'Quận Liên Chiểu, Đà Nẵng',
          },
        });
        await transaction.industrialZone.update({
          where: { code: 'HC' },
          data: { name: 'Tên do admin sửa', isActive: false },
        });
        await transaction.$executeRawUnsafe(migrationSql);

        expect(
          await transaction.industrialZone.findMany({
            where: { code: { in: ['HC', 'LC'] } },
            orderBy: { code: 'asc' },
            select: { code: true, name: true, isActive: true },
          }),
        ).toEqual([
          { code: 'HC', name: 'Tên do admin sửa', isActive: false },
          { code: 'LC', name: 'KCN Liên Chiểu', isActive: true },
        ]);
        throw rollback;
      }),
    ).rejects.toBe(rollback);
  });

  it('inserts the bimonthly and supplementary cycle rows in an idempotent data migration', async () => {
    const prisma = app.get(PrismaService);
    const migrationName =
      '20261127100000_report_cycle_types_bimonthly_supplementary_rows';
    const applied = await prisma.$queryRaw<{ finished: boolean }[]>`
      SELECT finished_at IS NOT NULL AS finished
      FROM _prisma_migrations
      WHERE migration_name = ${migrationName} AND rolled_back_at IS NULL`;
    expect(applied).toEqual([{ finished: true }]);

    const migrationSql = await readFile(
      fileURLToPath(
        new URL(
          `../prisma/migrations/${migrationName}/migration.sql`,
          import.meta.url,
        ),
      ),
      'utf8',
    );
    // Re-running over existing rows must neither fail nor duplicate them.
    await prisma.$executeRawUnsafe(migrationSql);

    const rows = await prisma.reportCycleType.findMany({
      where: { code: { in: ['bimonthly', 'supplementary'] } },
      select: { code: true, name: true, monthCount: true },
      orderBy: { code: 'asc' },
    });
    expect(rows).toEqual([
      { code: 'bimonthly', name: '2 tháng/lần', monthCount: 2 },
      { code: 'supplementary', name: 'Bổ sung', monthCount: null },
    ]);
    await expect(prisma.reportCycleType.count()).resolves.toBe(7);
  });

  it('lists portal cycle types without supplementary and bimonthly second', async () => {
    const prisma = app.get(PrismaService);
    const listed = await app.get(PortalRepository).listReportCycleTypes();
    const codes = await prisma.reportCycleType.findMany({
      where: { id: { in: listed.map((type) => type.id) } },
      select: { id: true, code: true },
    });
    const codeById = new Map(codes.map((type) => [type.id, type.code]));

    expect(listed.map((type) => codeById.get(type.id))).toEqual([
      'monthly',
      'bimonthly',
      'quarterly',
      'every_4_months',
      'semi_annual',
      'annual',
    ]);
  });

  it('allows the seeded admin to log in with the configured password', async () => {
    const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@ecopark.local';
    const password = process.env.SEED_ADMIN_PASSWORD ?? 'change-me-in-local';

    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('x-forwarded-for', nextLoginClientIp())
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
      .set('x-forwarded-for', nextLoginClientIp())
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

  it('enforces business mutation roles over real HTTP', async () => {
    const password = 'DirectAuth-2026!';
    const suffix = randomUUID();
    const target = await prisma().business.create({
      data: {
        name: 'HTTP Authorization Target',
        taxCode: `3${suffix.replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const businessOwner = await prisma().business.create({
      data: {
        name: 'HTTP Authorization Business Owner',
        taxCode: `2${suffix.replace(/\D/g, '').padEnd(9, '1').slice(0, 9)}`,
        email: `http-business-${suffix}@ecopark.local`,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const passwordHash = await new PasswordService().hash(password);
    const staffUsers = await Promise.all(
      (['data_entry', 'officer', 'viewer'] as const).map((role) =>
        prisma().user.create({
          data: {
            email: `http-${role}-${suffix}@ecopark.local`,
            passwordHash,
            fullName: `HTTP ${role}`,
            role,
            status: 'active',
          },
        }),
      ),
    );
    const businessUser = await prisma().user.create({
      data: {
        email: `http-business-user-${suffix}@ecopark.local`,
        passwordHash,
        fullName: 'HTTP Business User',
        role: 'business',
        status: 'active',
        businessId: businessOwner.id,
      },
    });

    const loginStaff = async (email: string, loginPassword = password) => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('x-forwarded-for', nextLoginClientIp())
        .send({ type: 'staff', email, password: loginPassword });
      expect(response.status).toBe(201);
      return response.body.data.accessToken as string;
    };
    const loginBusiness = async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .set('x-forwarded-for', nextLoginClientIp())
        .send({
          type: 'business',
          taxCode: businessOwner.taxCode,
          password,
        });
      expect(response.status).toBe(201);
      return response.body.data.accessToken as string;
    };

    try {
      const adminToken = await loginStaff(
        process.env.SEED_ADMIN_EMAIL ?? 'admin@ecopark.local',
        process.env.SEED_ADMIN_PASSWORD ?? 'change-me-in-local',
      );
      const dataEntryToken = await loginStaff(staffUsers[0]!.email);
      const officerToken = await loginStaff(staffUsers[1]!.email);
      const viewerToken = await loginStaff(staffUsers[2]!.email);
      const businessToken = await loginBusiness();

      for (const [role, token] of [
        ['admin', adminToken],
        ['data_entry', dataEntryToken],
        ['officer', officerToken],
        ['viewer', viewerToken],
      ] as const) {
        const detailResponse = await request(app.getHttpServer())
          .get(`/api/businesses/${target.id}`)
          .set('Authorization', `Bearer ${token}`);
        expect(detailResponse.status, `${role} GET detail`).toBe(200);
        expect(detailResponse.body).toMatchObject({
          data: {
            id: target.id,
            name: 'HTTP Authorization Target',
            zone: { id: 1 },
          },
        });
      }

      for (const [role, token] of [
        ['admin', adminToken],
        ['officer', officerToken],
        ['viewer', viewerToken],
      ] as const) {
        const historyResponse = await request(app.getHttpServer())
          .get(`/api/businesses/${target.id}/report-history`)
          .query({ page: 1, limit: 1, status: 'draft', search: 'HTTP' })
          .set('Authorization', `Bearer ${token}`);
        expect(historyResponse.status, `${role} business history`).toBe(200);
        expect(historyResponse.body).toMatchObject({
          data: { items: [], counts: expect.any(Object) },
          meta: { pagination: { page: 1, limit: 1, total: 0 } },
        });
      }

      const businessHistoryResponse = await request(app.getHttpServer())
        .get(`/api/businesses/${target.id}/report-history`)
        .set('Authorization', `Bearer ${businessToken}`);
      expect(businessHistoryResponse.status).toBe(403);

      const malformedHistoryResponse = await request(app.getHttpServer())
        .get('/api/businesses/not-an-id/report-history')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(malformedHistoryResponse.status).toBe(400);

      const missingHistoryResponse = await request(app.getHttpServer())
        .get('/api/businesses/2147483647/report-history')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingHistoryResponse.status).toBe(404);

      const ownDetailResponse = await request(app.getHttpServer())
        .get(`/api/businesses/${businessOwner.id}`)
        .set('Authorization', `Bearer ${businessToken}`);
      expect(ownDetailResponse.status).toBe(200);
      expect(ownDetailResponse.body.data.id).toBe(businessOwner.id);

      const foreignDetailResponse = await request(app.getHttpServer())
        .get(`/api/businesses/${target.id}`)
        .set('Authorization', `Bearer ${businessToken}`);
      expect(foreignDetailResponse.status).toBe(404);

      for (const [role, token] of [
        ['officer', officerToken],
        ['viewer', viewerToken],
        ['business', businessToken],
      ] as const) {
        const patchResponse = await request(app.getHttpServer())
          .patch(`/api/businesses/${target.id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({ name: `${role} must not update` });
        expect(patchResponse.status, `${role} PATCH`).toBe(403);

        const deleteResponse = await request(app.getHttpServer())
          .delete(`/api/businesses/${target.id}`)
          .set('Authorization', `Bearer ${token}`);
        expect(deleteResponse.status, `${role} DELETE`).toBe(403);
      }

      await expect(
        request(app.getHttpServer())
          .patch(`/api/businesses/${target.id}`)
          .set('Authorization', `Bearer ${dataEntryToken}`)
          .send({ name: 'Data Entry Updated' }),
      ).resolves.toMatchObject({ status: 200 });
      await expect(
        request(app.getHttpServer())
          .patch(`/api/businesses/${target.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Admin Updated' }),
      ).resolves.toMatchObject({ status: 200 });
      await expect(
        request(app.getHttpServer())
          .delete(`/api/businesses/${target.id}`)
          .set('Authorization', `Bearer ${adminToken}`),
      ).resolves.toMatchObject({ status: 200 });
    } finally {
      await prisma().authSession.deleteMany({
        where: {
          userId: {
            in: [...staffUsers.map((user) => user.id), businessUser.id],
          },
        },
      });
      await prisma().user.deleteMany({
        where: {
          id: { in: [...staffUsers.map((user) => user.id), businessUser.id] },
        },
      });
      await prisma().business.deleteMany({
        where: { id: { in: [target.id, businessOwner.id] } },
      });
    }
  });

  it('returns the standard validation contract for invalid query and body input', async () => {
    const invalidLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('x-forwarded-for', nextLoginClientIp())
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
      .set('x-forwarded-for', nextLoginClientIp())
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
    const repository = new BusinessesRepository(
      prisma(),
      audit as never,
      {} as never,
    );

    await expect(
      repository.createWithAudit(
        {
          name: 'Transaction Rollback Business',
          taxCode,
          zoneId: 1,
          operatingStatus: 'active',
        },
        1,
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

  it('updates and soft-deletes an uninvited business with audit-backed repository methods', async () => {
    const taxCode = `8${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const business = await prisma().business.create({
      data: {
        name: 'CRUD Integration Business',
        taxCode,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const recordInTransaction = vi.fn().mockResolvedValue(undefined);
    const repository = new BusinessesRepository(
      prisma(),
      {
        recordInTransaction,
      } as never,
      {} as never,
    );

    try {
      await repository.updateWithAudit(
        business.id,
        { name: 'CRUD Integration Business Updated' },
        1,
        { requireNoUser: false, now: new Date() },
        { actorId: 1, action: 'business.updated', entityType: 'business' },
      );
      await expect(
        prisma().business.findUnique({ where: { id: business.id } }),
      ).resolves.toMatchObject({ name: 'CRUD Integration Business Updated' });

      const deleted = await repository.softDeleteWithAudit(business.id, 1, {
        actorId: 1,
        action: 'business.deleted',
        entityType: 'business',
      });
      expect(deleted.status).toBe('deleted');
      if (deleted.status === 'deleted') {
        expect(deleted.deletedAt).toBeInstanceOf(Date);
      }
      await expect(
        prisma().business.findFirst({
          where: { id: business.id, deletedAt: null },
        }),
      ).resolves.toBeNull();
      expect(recordInTransaction).toHaveBeenNthCalledWith(
        1,
        expect.anything(),
        expect.objectContaining({
          actorId: 1,
          action: 'business.updated',
          entityType: 'business',
          entityId: business.id,
        }),
      );
      expect(recordInTransaction).toHaveBeenNthCalledWith(
        2,
        expect.anything(),
        expect.objectContaining({
          actorId: 1,
          action: 'business.deleted',
          entityType: 'business',
          entityId: business.id,
        }),
      );
    } finally {
      await prisma().business.delete({ where: { id: business.id } });
    }
  });

  it('makes a cycle change wait for the business row lock and see the report created under it', async () => {
    const database = prisma();
    const suffix = randomUUID();
    const taxCode = `7${suffix.replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const [monthly, quarterly] = await Promise.all(
      (['monthly', 'quarterly'] as const).map((code) =>
        database.reportCycleType.findFirstOrThrow({ where: { code } }),
      ),
    );
    // A far-future year keeps the fixture period clear of real data.
    const now = new Date('2091-06-15T10:00:00+07:00');
    const day = String((Number.parseInt(suffix.slice(0, 4), 16) % 28) + 1);
    const business = await database.business.create({
      data: {
        name: 'Cycle Lock Row Business',
        taxCode,
        zoneId: 1,
        operatingStatus: 'active',
        reportCycleTypeId: quarterly.id,
        createdById: 1,
        updatedById: 1,
      },
    });
    const period = await database.reportPeriod.create({
      data: {
        cycleTypeId: quarterly.id,
        name: `Cycle lock row ${suffix}`,
        startDate: new Date(`2091-04-${day.padStart(2, '0')}T00:00:00.000Z`),
        endDate: new Date('2091-06-30T00:00:00.000Z'),
        submissionDeadline: new Date('2091-07-15T16:59:59.999Z'),
      },
    });
    const repository = new BusinessesRepository(
      database,
      { recordInTransaction: vi.fn().mockResolvedValue(undefined) } as never,
      {} as never,
    );
    let markLocked = () => {};
    const locked = new Promise<void>((resolve) => {
      markLocked = resolve;
    });
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });

    try {
      // Stands in for draft creation: lock, then insert the first recurring
      // report of the year, and commit only when released.
      const holder = database.$transaction(
        async (transaction) => {
          await lockBusinessRow(transaction, business.id);
          await transaction.report.create({
            data: { businessId: business.id, periodId: period.id },
          });
          markLocked();
          await released;
        },
        { timeout: 5000 },
      );
      await locked;

      let settled = false;
      const change = repository
        .updateWithAudit(
          business.id,
          { reportCycleTypeId: monthly.id },
          1,
          { requireNoUser: false, now },
          { actorId: 1, action: 'business.updated', entityType: 'business' },
        )
        .finally(() => {
          settled = true;
        });

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(settled).toBe(false);

      release();
      await holder;
      // The lock check runs after the wait, so it sees the committed report.
      await expect(change).resolves.toEqual({
        status: 'cycle_locked',
        year: 2091,
      });
      await expect(
        database.business.findUnique({ where: { id: business.id } }),
      ).resolves.toMatchObject({ reportCycleTypeId: quarterly.id });
    } finally {
      release();
      await database.report.deleteMany({ where: { businessId: business.id } });
      await database.reportPeriod.delete({ where: { id: period.id } });
      await database.business.delete({ where: { id: business.id } });
    }
  });

  it('commits invitation user, token, and audit atomically and blocks linked deletion', async () => {
    const taxCode = `5${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const business = await prisma().business.create({
      data: {
        name: 'Invitation Atomicity Business',
        taxCode,
        email: `invite-${randomUUID()}@ecopark.local`,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const audit = { recordInTransaction: vi.fn().mockResolvedValue(undefined) };
    const repository = new BusinessesRepository(
      prisma(),
      audit as never,
      new AccountTokensRepository(prisma()),
    );
    const rawToken = `raw-${randomUUID()}`;
    const tokenHash = randomUUID().replace(/-/g, '').padEnd(64, '0');

    try {
      const invitation = await repository.inviteWithAudit({
        businessId: business.id,
        actorId: 1,
        rawToken,
        tokenHash,
        expiresAt: new Date(Date.now() + 86_400_000),
        event: {
          actorId: 1,
          action: 'business.invitation_sent',
          entityType: 'business',
        },
      });
      expect(invitation.status).toBe('sent');
      const user = await prisma().user.findUnique({
        where: { businessId: business.id },
      });
      expect(user).toMatchObject({ email: business.email, role: 'business' });
      await expect(
        prisma().accountToken.findFirst({
          where: { userId: user!.id, tokenHash },
        }),
      ).resolves.toMatchObject({ purpose: 'activation' });
      expect(audit.recordInTransaction).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ entityId: business.id, actorId: 1 }),
      );

      await expect(
        repository.updateWithAudit(
          business.id,
          { name: 'Should Not Update' },
          1,
          { requireNoUser: true, now: new Date() },
          { actorId: 1, action: 'business.updated', entityType: 'business' },
        ),
      ).resolves.toEqual({ status: 'forbidden' });
      await expect(
        repository.softDeleteWithAudit(business.id, 1, {
          actorId: 1,
          action: 'business.deleted',
          entityType: 'business',
        }),
      ).resolves.toEqual({ status: 'blocked', reason: 'linked_user' });
    } finally {
      await prisma().accountToken.deleteMany({ where: { tokenHash } });
      await prisma().user.deleteMany({ where: { businessId: business.id } });
      await prisma().business.delete({ where: { id: business.id } });
    }
  });

  it('rolls back invitation user and token when audit write fails', async () => {
    const taxCode = `4${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const business = await prisma().business.create({
      data: {
        name: 'Invitation Rollback Business',
        taxCode,
        email: `rollback-${randomUUID()}@ecopark.local`,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const repository = new BusinessesRepository(
      prisma(),
      {
        recordInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('audit invitation failed')),
      } as never,
      new AccountTokensRepository(prisma()),
    );
    const tokenHash = randomUUID().replace(/-/g, '').padEnd(64, '1');

    try {
      await expect(
        repository.inviteWithAudit({
          businessId: business.id,
          actorId: 1,
          rawToken: `raw-${randomUUID()}`,
          tokenHash,
          expiresAt: new Date(Date.now() + 86_400_000),
          event: {
            actorId: 1,
            action: 'business.invitation_sent',
            entityType: 'business',
          },
        }),
      ).rejects.toThrow('audit invitation failed');
      await expect(
        prisma().user.findUnique({ where: { businessId: business.id } }),
      ).resolves.toBeNull();
      await expect(
        prisma().accountToken.findFirst({ where: { tokenHash } }),
      ).resolves.toBeNull();
    } finally {
      await prisma().business.delete({ where: { id: business.id } });
    }
  });

  describe('invitation with an email', () => {
    const event = {
      actorId: 1,
      action: 'business.invitation_sent',
      entityType: 'business',
    };

    async function createBusiness(email: string | null) {
      const taxCode = `8${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
      return prisma().business.create({
        data: {
          name: 'Invitation Email Business',
          taxCode,
          email,
          zoneId: 1,
          operatingStatus: 'active',
          createdById: 1,
          updatedById: 1,
        },
      });
    }

    function repositoryWith(recordInTransaction = vi.fn()) {
      return {
        audit: recordInTransaction,
        repository: new BusinessesRepository(
          prisma(),
          { recordInTransaction } as never,
          new AccountTokensRepository(prisma()),
        ),
      };
    }

    function invite(
      repository: BusinessesRepository,
      businessId: number,
      email?: string,
    ) {
      return repository.inviteWithAudit({
        businessId,
        actorId: 1,
        rawToken: `raw-${randomUUID()}`,
        tokenHash: randomUUID().replace(/-/g, '').padEnd(64, '0'),
        expiresAt: new Date(Date.now() + 86_400_000),
        event,
        ...(email === undefined ? {} : { email }),
      });
    }

    async function cleanup(businessIds: number[], userEmails: string[] = []) {
      const users = await prisma().user.findMany({
        where: {
          OR: [
            { businessId: { in: businessIds } },
            { email: { in: userEmails } },
          ],
        },
        select: { id: true },
      });
      const userIds = users.map(({ id }) => id);
      await prisma().accountToken.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma().user.deleteMany({ where: { id: { in: userIds } } });
      await prisma().business.deleteMany({
        where: { id: { in: businessIds } },
      });
    }

    it('invites a business without email using the given email', async () => {
      const business = await createBusiness(null);
      const email = `new-${randomUUID()}@ecopark.local`;
      const { repository, audit } = repositoryWith();
      try {
        await expect(
          invite(repository, business.id, email),
        ).resolves.toMatchObject({
          status: 'sent',
          businessEmail: email,
          userEmail: email,
        });
        await expect(
          prisma().business.findUnique({ where: { id: business.id } }),
        ).resolves.toMatchObject({ email });
        await expect(
          prisma().user.findUnique({ where: { businessId: business.id } }),
        ).resolves.toMatchObject({ email, status: 'invited' });
        expect(audit).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            metadata: expect.objectContaining({ emailChanged: true }),
          }),
        );
      } finally {
        await cleanup([business.id]);
      }
    });

    it('changes the email of an invited account on resend', async () => {
      const business = await createBusiness(
        `old-${randomUUID()}@ecopark.local`,
      );
      const email = `changed-${randomUUID()}@ecopark.local`;
      const { repository } = repositoryWith();
      try {
        await invite(repository, business.id);
        await expect(
          invite(repository, business.id, email),
        ).resolves.toMatchObject({ status: 'sent' });
        const user = await prisma().user.findUnique({
          where: { businessId: business.id },
        });
        expect(user).toMatchObject({ email });
        await expect(
          prisma().business.findUnique({ where: { id: business.id } }),
        ).resolves.toMatchObject({ email });
        await expect(
          prisma().accountToken.count({ where: { userId: user!.id } }),
        ).resolves.toBe(2);
      } finally {
        await cleanup([business.id]);
      }
    });

    it('keeps the account email when resent with the same email', async () => {
      const email = `same-${randomUUID()}@ecopark.local`;
      const business = await createBusiness(email);
      const { repository, audit } = repositoryWith();
      try {
        await invite(repository, business.id);
        await expect(
          invite(repository, business.id, email),
        ).resolves.toMatchObject({ status: 'sent' });
        expect(audit).toHaveBeenLastCalledWith(
          expect.anything(),
          expect.objectContaining({
            metadata: expect.objectContaining({ emailChanged: false }),
          }),
        );
      } finally {
        await cleanup([business.id]);
      }
    });

    it('rejects an email change for an activated account', async () => {
      const email = `active-${randomUUID()}@ecopark.local`;
      const business = await createBusiness(email);
      const { repository } = repositoryWith();
      try {
        await invite(repository, business.id);
        await prisma().user.update({
          where: { businessId: business.id },
          data: { status: 'active', passwordHash: 'hash' },
        });
        const user = await prisma().user.findUniqueOrThrow({
          where: { businessId: business.id },
        });
        await expect(
          invite(
            repository,
            business.id,
            `other-${randomUUID()}@ecopark.local`,
          ),
        ).resolves.toEqual({ status: 'email_locked' });
        await expect(
          prisma().user.findUnique({ where: { id: user.id } }),
        ).resolves.toMatchObject({ email });
        await expect(
          prisma().business.findUnique({ where: { id: business.id } }),
        ).resolves.toMatchObject({ email });
        await expect(
          prisma().accountToken.count({ where: { userId: user.id } }),
        ).resolves.toBe(1);
      } finally {
        await cleanup([business.id]);
      }
    });

    it('accepts an email already used by another business account', async () => {
      const shared = `shared-invite-${randomUUID()}@ecopark.local`;
      const first = await createBusiness(shared);
      const second = await createBusiness(null);
      const { repository } = repositoryWith();
      try {
        await invite(repository, first.id);
        await expect(
          invite(repository, second.id, shared),
        ).resolves.toMatchObject({ status: 'sent', userEmail: shared });
      } finally {
        await cleanup([first.id, second.id]);
      }
    });

    it('rolls back the email when the audit fails', async () => {
      const business = await createBusiness(null);
      const { repository } = repositoryWith(
        vi.fn().mockRejectedValue(new Error('audit email failed')),
      );
      try {
        await expect(
          invite(
            repository,
            business.id,
            `rollback-${randomUUID()}@ecopark.local`,
          ),
        ).rejects.toThrow('audit email failed');
        await expect(
          prisma().business.findUnique({ where: { id: business.id } }),
        ).resolves.toMatchObject({ email: null });
        await expect(
          prisma().user.count({ where: { businessId: business.id } }),
        ).resolves.toBe(0);
      } finally {
        await cleanup([business.id]);
      }
    });
  });

  it('rolls back a business update when its audit write fails', async () => {
    const taxCode = `7${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const business = await prisma().business.create({
      data: {
        name: 'Update Rollback Business',
        taxCode,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const repository = new BusinessesRepository(
      prisma(),
      {
        recordInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('audit update failed')),
      } as never,
      {} as never,
    );

    try {
      await expect(
        repository.updateWithAudit(
          business.id,
          { name: 'Should Roll Back' },
          1,
          { requireNoUser: false, now: new Date() },
          { actorId: 1, action: 'business.updated', entityType: 'business' },
        ),
      ).rejects.toThrow('audit update failed');
      await expect(
        prisma().business.findUnique({ where: { id: business.id } }),
      ).resolves.toMatchObject({ name: 'Update Rollback Business' });
    } finally {
      await prisma().business.delete({ where: { id: business.id } });
    }
  });

  it('rolls back a business soft delete when its audit write fails', async () => {
    const taxCode = `6${randomUUID().replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`;
    const business = await prisma().business.create({
      data: {
        name: 'Delete Rollback Business',
        taxCode,
        zoneId: 1,
        operatingStatus: 'active',
        createdById: 1,
        updatedById: 1,
      },
    });
    const repository = new BusinessesRepository(
      prisma(),
      {
        recordInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('audit delete failed')),
      } as never,
      {} as never,
    );

    try {
      await expect(
        repository.softDeleteWithAudit(business.id, 1, {
          actorId: 1,
          action: 'business.deleted',
          entityType: 'business',
        }),
      ).rejects.toThrow('audit delete failed');
      await expect(
        prisma().business.findUnique({ where: { id: business.id } }),
      ).resolves.toMatchObject({ deletedAt: null });
    } finally {
      await prisma().business.delete({ where: { id: business.id } });
    }
  });

  it('commits report reopen history and rolls back the report when audit fails', async () => {
    const database = prisma();
    const suffix = randomUUID();
    const cycleType = await database.reportCycleType.findFirstOrThrow();
    const business = await database.business.create({
      data: {
        name: 'Report Reopen Integration Business',
        taxCode: `9${suffix.replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`,
        zoneId: 1,
        operatingStatus: 'active',
        reportCycleTypeId: cycleType.id,
        createdById: 1,
        updatedById: 1,
      },
    });
    const period = await database.reportPeriod.create({
      data: {
        cycleTypeId: cycleType.id,
        name: `Report reopen integration ${suffix}`,
        startDate: new Date('2099-01-01T00:00:00.000Z'),
        endDate: new Date('2099-12-31T00:00:00.000Z'),
      },
    });
    const report = await database.report.create({
      data: {
        businessId: business.id,
        periodId: period.id,
        status: 'approved',
        version: 7,
        stepProgress: {
          create: [
            'general_production',
            'environment_eco_industrial',
            'wastewater_reuse',
            'solid_waste',
            'byproduct_exchange',
            'emissions',
          ].map((stepKey) => ({ stepKey, status: 'draft' })),
        },
      },
    });
    const command = {
      reportId: report.id,
      expectedVersion: 7,
      reason: 'Corrected official production figures.',
    } as const;

    try {
      const repository = new ReportsRepository(
        database,
        new AuditLogService(database),
      );
      await expect(
        repository.reopenWithAudit({
          command,
          actor: { id: 1, role: 'admin' },
          now: new Date('2026-11-22T18:00:00.000Z'),
        }),
      ).resolves.toEqual({ status: 'applied' });
      await expect(
        database.report.findUnique({ where: { id: report.id } }),
      ).resolves.toMatchObject({ status: 'draft', version: 8 });
      await expect(
        database.reportStatusHistory.findFirst({
          where: { reportId: report.id, toStatus: 'draft' },
        }),
      ).resolves.toMatchObject({
        fromStatus: 'approved',
        note: command.reason,
        changedById: 1,
      });
      await expect(
        database.auditLog.findFirst({
          where: {
            entityType: 'report',
            entityId: report.id,
            action: 'report.reopened',
          },
        }),
      ).resolves.toMatchObject({
        actorId: 1,
        metadata: { fromStatus: 'approved', reason: command.reason },
      });

      await database.reportStatusHistory.deleteMany({
        where: { reportId: report.id },
      });
      await database.auditLog.deleteMany({
        where: { entityType: 'report', entityId: report.id },
      });
      await database.report.update({
        where: { id: report.id },
        data: { status: 'approved', version: 11 },
      });

      const failingRepository = new ReportsRepository(database, {
        recordInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('audit reopen failed')),
      } as never);
      await expect(
        failingRepository.reopenWithAudit({
          command: { ...command, expectedVersion: 11 },
          actor: { id: 1, role: 'admin' },
          now: new Date('2026-11-22T18:00:00.000Z'),
        }),
      ).rejects.toThrow('audit reopen failed');
      await expect(
        database.report.findUnique({ where: { id: report.id } }),
      ).resolves.toMatchObject({ status: 'approved', version: 11 });
      await expect(
        database.reportStatusHistory.count({ where: { reportId: report.id } }),
      ).resolves.toBe(0);
      await expect(
        database.auditLog.count({
          where: { entityType: 'report', entityId: report.id },
        }),
      ).resolves.toBe(0);

      await database.report.update({
        where: { id: report.id },
        data: { status: 'approved', version: 12 },
      });
      const historyFailurePrisma = {
        $transaction: (
          run: (transaction: unknown) => Promise<unknown>,
          options: unknown,
        ) =>
          database.$transaction(
            async (transaction) =>
              run({
                ...transaction,
                reportStatusHistory: {
                  ...transaction.reportStatusHistory,
                  create: vi
                    .fn()
                    .mockRejectedValue(new Error('history reopen failed')),
                },
              }),
            options as never,
          ),
      };
      const historyFailingRepository = new ReportsRepository(
        historyFailurePrisma as never,
        new AuditLogService(database),
      );
      await expect(
        historyFailingRepository.reopenWithAudit({
          command: { ...command, expectedVersion: 12 },
          actor: { id: 1, role: 'admin' },
          now: new Date('2026-11-22T18:00:00.000Z'),
        }),
      ).rejects.toThrow('history reopen failed');
      await expect(
        database.report.findUnique({ where: { id: report.id } }),
      ).resolves.toMatchObject({ status: 'approved', version: 12 });
      await expect(
        database.reportStatusHistory.count({ where: { reportId: report.id } }),
      ).resolves.toBe(0);

      await database.report.update({
        where: { id: report.id },
        data: { status: 'approved', version: 13 },
      });
      const concurrentRepository = new ReportsRepository(
        database,
        new AuditLogService(database),
      );
      const concurrentResults = await Promise.all([
        concurrentRepository.reopenWithAudit({
          command: { ...command, expectedVersion: 13 },
          actor: { id: 1, role: 'admin' },
          now: new Date('2026-11-22T18:00:00.000Z'),
        }),
        concurrentRepository.reopenWithAudit({
          command: { ...command, expectedVersion: 13 },
          actor: { id: 1, role: 'admin' },
          now: new Date('2026-11-22T18:00:00.000Z'),
        }),
      ]);
      expect(concurrentResults).toEqual(
        expect.arrayContaining([
          { status: 'applied' },
          { status: 'predicate_miss' },
        ]),
      );
    } finally {
      await database.auditLog.deleteMany({
        where: { entityType: 'report', entityId: report.id },
      });
      await database.report.delete({ where: { id: report.id } });
      await database.reportPeriod.delete({ where: { id: period.id } });
      await database.business.delete({ where: { id: business.id } });
    }
  });

  it('commits report review audit and rolls back review and resubmission failures', async () => {
    const database = prisma();
    const suffix = randomUUID();
    const cycleType = await database.reportCycleType.findFirstOrThrow();
    const business = await database.business.create({
      data: {
        name: 'Report Review Integration Business',
        taxCode: `8${suffix.replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`,
        zoneId: 1,
        operatingStatus: 'active',
        reportCycleTypeId: cycleType.id,
        createdById: 1,
        updatedById: 1,
      },
    });
    const period = await database.reportPeriod.create({
      data: {
        cycleTypeId: cycleType.id,
        name: `Report review integration ${suffix}`,
        startDate: new Date('2020-01-01T00:00:00.000Z'),
        endDate: new Date('2099-12-31T00:00:00.000Z'),
        submissionDeadline: new Date('2099-12-31T23:59:59.000Z'),
      },
    });
    const report = await database.report.create({
      data: {
        businessId: business.id,
        periodId: period.id,
        status: 'under_review',
        version: 7,
        submittedById: 1,
      },
    });
    const reviewCommand = {
      reportId: report.id,
      expectedVersion: 7,
      decision: 'rejected',
      comment: 'Please correct the production figures.',
    } as const;
    const now = new Date('2026-11-22T18:00:00.000Z');

    try {
      const repository = new ReportsRepository(
        database,
        new AuditLogService(database),
      );
      await expect(
        repository.reviewWithAudit({
          command: reviewCommand,
          actor: { id: 1, role: 'officer' },
          now,
        }),
      ).resolves.toEqual({ status: 'applied' });
      await expect(
        database.report.findUnique({ where: { id: report.id } }),
      ).resolves.toMatchObject({
        status: 'rejected',
        version: 8,
        reviewedById: 1,
        reviewedAt: now,
        reviewNote: reviewCommand.comment,
      });
      await expect(
        database.reportStatusHistory.findFirst({
          where: { reportId: report.id, toStatus: 'rejected' },
        }),
      ).resolves.toMatchObject({
        fromStatus: 'under_review',
        changedById: 1,
        note: reviewCommand.comment,
      });
      await expect(
        database.auditLog.findFirst({
          where: {
            entityType: 'report',
            entityId: report.id,
            action: 'report.rejected',
          },
        }),
      ).resolves.toMatchObject({
        actorId: 1,
        metadata: {
          fromStatus: 'under_review',
          decision: 'rejected',
          comment: reviewCommand.comment,
        },
      });

      await database.reportStatusHistory.deleteMany({
        where: { reportId: report.id },
      });
      await database.auditLog.deleteMany({
        where: { entityType: 'report', entityId: report.id },
      });
      await database.report.update({
        where: { id: report.id },
        data: {
          status: 'under_review',
          version: 9,
          reviewedById: null,
          reviewedAt: null,
          reviewNote: null,
        },
      });

      const failingRepository = new ReportsRepository(database, {
        recordInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('audit review failed')),
      } as never);
      await expect(
        failingRepository.reviewWithAudit({
          command: { ...reviewCommand, expectedVersion: 9 },
          actor: { id: 1, role: 'officer' },
          now,
        }),
      ).rejects.toThrow('audit review failed');
      await expect(
        database.report.findUnique({ where: { id: report.id } }),
      ).resolves.toMatchObject({
        status: 'under_review',
        version: 9,
        reviewedById: null,
        reviewedAt: null,
        reviewNote: null,
      });
      await expect(
        database.reportStatusHistory.count({ where: { reportId: report.id } }),
      ).resolves.toBe(0);
      await expect(
        database.auditLog.count({
          where: { entityType: 'report', entityId: report.id },
        }),
      ).resolves.toBe(0);

      await database.report.update({
        where: { id: report.id },
        data: {
          status: 'rejected',
          version: 11,
          reviewedById: 1,
          reviewedAt: now,
          reviewNote: 'Previous conclusion',
        },
      });
      await expect(
        repository.submitWithAudit({
          command: { reportId: report.id, expectedVersion: 11 },
          actor: { id: 1, role: 'officer' },
          now,
        }),
      ).resolves.toEqual({ status: 'applied' });
      await expect(
        database.report.findUnique({ where: { id: report.id } }),
      ).resolves.toMatchObject({
        status: 'under_review',
        version: 12,
        reviewedById: null,
        reviewedAt: null,
        reviewNote: null,
      });
      await expect(
        database.reportStatusHistory.findFirst({
          where: { reportId: report.id, toStatus: 'under_review' },
        }),
      ).resolves.toMatchObject({ fromStatus: 'rejected', changedById: 1 });
      await expect(
        database.auditLog.findFirst({
          where: {
            entityType: 'report',
            entityId: report.id,
            action: 'report.submitted',
          },
        }),
      ).resolves.toMatchObject({ actorId: 1 });
    } finally {
      await database.auditLog.deleteMany({
        where: { entityType: 'report', entityId: report.id },
      });
      await database.report.delete({ where: { id: report.id } });
      await database.reportPeriod.delete({ where: { id: period.id } });
      await database.business.delete({ where: { id: business.id } });
    }
  });

  describe('report period transactions', () => {
    const ADMIN = { id: 1, role: 'admin' } as const;
    const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
    const endOfDay = (iso: string) => new Date(`${iso}T23:59:59.999+07:00`);

    async function cycleId(code: ReportCycleCode): Promise<number> {
      const cycle = await prisma().reportCycleType.findUniqueOrThrow({
        where: { code },
        select: { id: true },
      });
      return cycle.id;
    }

    function yearWhere(year: number): Prisma.ReportPeriodWhereInput {
      return {
        startDate: { gte: day(`${year}-01-01`), lt: day(`${year + 1}-01-01`) },
      };
    }

    /** Removes every fixture period (and its reports and audit rows) in the years. */
    async function removePeriodsInYears(years: number[]): Promise<void> {
      const database = prisma();
      const periods = await database.reportPeriod.findMany({
        where: { OR: years.map(yearWhere) },
        select: { id: true },
      });
      const ids = periods.map((period) => period.id);
      await database.report.deleteMany({ where: { periodId: { in: ids } } });
      await database.auditLog.deleteMany({
        where: { entityType: 'report_period', entityId: { in: ids } },
      });
      await database.reportPeriod.deleteMany({ where: { id: { in: ids } } });
    }

    async function createBusiness(
      name: string,
      reportCycleTypeId: number | null,
    ) {
      const suffix = randomUUID();
      return prisma().business.create({
        data: {
          name,
          taxCode: `6${suffix.replace(/\D/g, '').padEnd(9, '0').slice(0, 9)}`,
          zoneId: 1,
          operatingStatus: 'active',
          reportCycleTypeId,
          createdById: 1,
          updatedById: 1,
        },
      });
    }

    function serviceWith(repository: ReportPeriodsRepository) {
      return new ReportPeriodsService(repository, new ReportPeriodsMapper());
    }

    /** The period of a write that must have succeeded. */
    function savedPeriod(outcome: { status: string; period?: { id: number } }) {
      if (outcome.status !== 'saved' || !outcome.period) {
        throw new Error(`expected a saved period, got ${outcome.status}`);
      }
      return outcome.period;
    }

    function quarterlyInput(
      name: string,
      cycleTypeId: number,
      startDate: string,
      endDate: string,
    ) {
      return {
        name,
        cycleTypeId,
        isSupplementary: false,
        startDate: day(startDate),
        endDate: day(endDate),
        submissionDeadline: endOfDay(endDate),
      };
    }

    type TransactionRun = (tx: Prisma.TransactionClient) => Promise<unknown>;
    type TransactionOptions = Parameters<PrismaService['$transaction']>[1];

    /**
     * Wraps PrismaService so every `reportPeriod.findMany` inside an
     * interactive transaction calls `afterRead` (with the read count) before
     * returning, letting a test act between a transaction's read and write.
     */
    function interceptPeriodReads(
      database: PrismaService,
      afterRead: (count: number) => Promise<void>,
    ): PrismaService {
      let reads = 0;
      const wrapTransaction = (tx: Prisma.TransactionClient) =>
        new Proxy(tx, {
          get(target, property) {
            const value: unknown = Reflect.get(target, property);
            if (property !== 'reportPeriod') return value;
            const delegate = value as Prisma.TransactionClient['reportPeriod'];
            return new Proxy(delegate, {
              get(inner, key) {
                const member: unknown = Reflect.get(inner, key);
                if (typeof member !== 'function') return member;
                if (key !== 'findMany') return member.bind(inner);
                return async (...args: unknown[]) => {
                  const rows: unknown = await member.apply(inner, args);
                  reads += 1;
                  await afterRead(reads);
                  return rows;
                };
              },
            });
          },
        });
      return new Proxy(database, {
        get(target, property) {
          if (property === '$transaction') {
            return (run: TransactionRun, options?: TransactionOptions) =>
              target.$transaction((tx) => run(wrapTransaction(tx)), options);
          }
          const value: unknown = Reflect.get(target, property);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    }

    it('lets only one of two concurrent overlapping creates commit', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      await removePeriodsInYears([2097]);

      // Both first-attempt conflict reads wait for each other, so both
      // SERIALIZABLE transactions read the empty year before either writes.
      let bothRead = () => {};
      const barrier = new Promise<void>((resolve) => {
        bothRead = resolve;
      });
      let periodReads = 0;
      const gated = interceptPeriodReads(database, async (count) => {
        periodReads = count;
        if (count > 2) return;
        if (count === 2) bothRead();
        await barrier;
      });
      const repository = new ReportPeriodsRepository(
        gated,
        new AuditLogService(database),
      );

      try {
        const results = await Promise.all([
          repository.createWithAudit(
            quarterlyInput(
              'Race A 2097',
              quarterly,
              '2097-01-01',
              '2097-03-31',
            ),
            1,
          ),
          repository.createWithAudit(
            quarterlyInput(
              'Race B 2097',
              quarterly,
              '2097-02-01',
              '2097-04-30',
            ),
            1,
          ),
        ]);

        expect(results.map((result) => result.status).sort()).toEqual([
          'overlap',
          'saved',
        ]);
        // The loser hit the serialization failure and retried its read once.
        expect(periodReads).toBe(3);

        const rows = await database.reportPeriod.findMany({
          where: yearWhere(2097),
          select: { id: true },
        });
        expect(rows).toHaveLength(1);
        await expect(
          database.auditLog.count({
            where: {
              entityType: 'report_period',
              entityId: { in: rows.map((row) => row.id) },
            },
          }),
        ).resolves.toBe(1);
      } finally {
        await removePeriodsInYears([2097]);
      }
    });

    it('rolls back create and generate when the audit write fails', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      const audit = {
        recordInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('period audit failed')),
        recordManyInTransaction: vi
          .fn()
          .mockRejectedValue(new Error('period audit many failed')),
      };
      const repository = new ReportPeriodsRepository(database, audit as never);
      await removePeriodsInYears([2094]);

      try {
        await expect(
          repository.createWithAudit(
            quarterlyInput(
              'Năm 2094 - Quý 1',
              quarterly,
              '2094-01-01',
              '2094-03-31',
            ),
            1,
          ),
        ).rejects.toThrow('period audit failed');
        await expect(
          database.reportPeriod.count({ where: yearWhere(2094) }),
        ).resolves.toBe(0);

        await expect(
          serviceWith(repository).generate(
            {
              year: 2094,
              cycleTypes: ['quarterly', 'monthly'],
              skipExisting: true,
              dryRun: false,
            },
            ADMIN,
          ),
        ).rejects.toThrow('period audit many failed');
        expect(audit.recordManyInTransaction).toHaveBeenCalledOnce();
        await expect(
          database.reportPeriod.count({ where: yearWhere(2094) }),
        ).resolves.toBe(0);
      } finally {
        await removePeriodsInYears([2094]);
      }
    });

    it('skips a single create that commits while generate is between read and write', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      await removePeriodsInYears([2091]);

      let markRead = () => {};
      const firstRead = new Promise<void>((resolve) => {
        markRead = resolve;
      });
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      let periodReads = 0;
      const gated = interceptPeriodReads(database, async (count) => {
        periodReads = count;
        if (count !== 1) return;
        markRead();
        await released;
      });
      const generator = serviceWith(
        new ReportPeriodsRepository(gated, new AuditLogService(database)),
      );

      try {
        const generating = generator.generate(
          {
            year: 2091,
            cycleTypes: ['quarterly'],
            skipExisting: true,
            dryRun: false,
          },
          ADMIN,
        );
        // Generate has read the year inside its SERIALIZABLE transaction and
        // waits; the competing create commits before generate writes.
        await Promise.race([
          firstRead,
          generating.then(() => {
            throw new Error('generate finished before its conflict read');
          }),
        ]);
        const single = await app
          .get(ReportPeriodsRepository)
          .createWithAudit(
            quarterlyInput(
              'Năm 2091 - Quý 3',
              quarterly,
              '2091-07-01',
              '2091-09-30',
            ),
            1,
          );
        release();

        const result = await generating;
        expect(result.status).toBe(201);
        expect(result.body.created.map((period) => period.name)).toEqual([
          'Năm 2091 - Quý 1',
          'Năm 2091 - Quý 2',
          'Năm 2091 - Quý 4',
        ]);
        expect(
          result.body.planned.find((item) => item.name === 'Năm 2091 - Quý 3'),
        ).toMatchObject({
          outcome: 'skip_existing',
          skipReason: 'start_date',
          conflictWithId: savedPeriod(single).id,
        });
        // The first attempt lost the race and the retry re-read the year.
        expect(periodReads).toBe(2);

        const rows = await database.reportPeriod.findMany({
          where: { cycleTypeId: quarterly, ...yearWhere(2091) },
          select: { id: true },
        });
        expect(rows).toHaveLength(4);
        await expect(
          database.auditLog.count({
            where: {
              entityType: 'report_period',
              action: 'report_period.created',
              entityId: { in: rows.map((row) => row.id) },
            },
          }),
        ).resolves.toBe(4);
      } finally {
        release();
        await removePeriodsInYears([2091]);
      }
    });

    it('skips an archived period on the same start date without a unique violation', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      await removePeriodsInYears([2092]);

      try {
        const archived = await database.reportPeriod.create({
          data: {
            name: 'Năm 2092 - Quý 1',
            cycleTypeId: quarterly,
            startDate: day('2092-01-01'),
            endDate: day('2092-03-31'),
            submissionDeadline: endOfDay('2092-03-31'),
            archivedAt: new Date('2091-12-01T00:00:00.000Z'),
            archivedById: 1,
          },
        });
        const service = app.get(ReportPeriodsService);

        await expect(
          service.generate(
            {
              year: 2092,
              cycleTypes: ['quarterly'],
              skipExisting: false,
              dryRun: false,
            },
            ADMIN,
          ),
        ).rejects.toMatchObject({
          code: 'PERIOD_OVERLAP',
          details: {
            conflicts: [
              { id: archived.id, name: archived.name, reason: 'start_date' },
            ],
          },
        });

        const result = await service.generate(
          {
            year: 2092,
            cycleTypes: ['quarterly'],
            skipExisting: true,
            dryRun: false,
          },
          ADMIN,
        );
        expect(result.body.created).toHaveLength(3);
        expect(result.body.planned[0]).toMatchObject({
          name: 'Năm 2092 - Quý 1',
          outcome: 'skip_existing',
          skipReason: 'start_date',
          conflictWithId: archived.id,
        });
        await expect(
          database.reportPeriod.count({
            where: { cycleTypeId: quarterly, ...yearWhere(2092) },
          }),
        ).resolves.toBe(4);
      } finally {
        await removePeriodsInYears([2092]);
      }
    });

    it('generates 28 periods for six cycles with relations and one audit row each', async () => {
      const database = prisma();
      await removePeriodsInYears([2093]);

      try {
        const repository = app.get(ReportPeriodsRepository);
        const generated = await serviceWith(repository).generate(
          {
            year: 2093,
            cycleTypes: [
              'monthly',
              'bimonthly',
              'quarterly',
              'every_4_months',
              'biannual',
              'annual',
            ],
            skipExisting: true,
            dryRun: false,
          },
          ADMIN,
        );

        expect(generated.status).toBe(201);
        expect(generated.body.created).toHaveLength(28);
        expect(
          generated.body.planned.every((item) => item.outcome === 'create'),
        ).toBe(true);
        const counts = generated.body.created.reduce<Record<string, number>>(
          (acc, period) => ({
            ...acc,
            [period.cycleType]: (acc[period.cycleType] ?? 0) + 1,
          }),
          {},
        );
        expect(counts).toEqual({
          monthly: 12,
          bimonthly: 6,
          quarterly: 4,
          every_4_months: 3,
          biannual: 2,
          annual: 1,
        });
        for (const period of generated.body.created) {
          expect(period).toMatchObject({
            archivedBy: null,
            reportCount: 0,
            status: 'upcoming',
          });
        }

        const ids = generated.body.created.map((period) => period.id);
        const audits = await database.auditLog.findMany({
          where: { entityType: 'report_period', entityId: { in: ids } },
          select: { entityId: true, action: true, metadata: true },
        });
        expect(audits).toHaveLength(28);
        expect(audits.map((audit) => audit.entityId).sort()).toEqual(
          [...ids].sort(),
        );
        expect(
          audits.every(
            (audit) =>
              audit.action === 'report_period.created' &&
              (audit.metadata as { source?: unknown }).source === 'generate',
          ),
        ).toBe(true);
        await expect(
          database.reportPeriod.count({ where: yearWhere(2093) }),
        ).resolves.toBe(28);
      } finally {
        await removePeriodsInYears([2093]);
      }
    });

    it('lets only one of two concurrent archives succeed', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      await removePeriodsInYears([2093]);

      try {
        const period = await database.reportPeriod.create({
          data: {
            name: 'Năm 2093 - Quý 1',
            cycleTypeId: quarterly,
            startDate: day('2093-01-01'),
            endDate: day('2093-03-31'),
            submissionDeadline: endOfDay('2093-03-31'),
          },
        });
        const repository = app.get(ReportPeriodsRepository);

        const results = await Promise.all([
          repository.archiveWithAudit(period.id, 1, 'first'),
          repository.archiveWithAudit(period.id, 1, 'second'),
        ]);

        expect(results.map((result) => result.status).sort()).toEqual([
          'archived',
          'saved',
        ]);
        await expect(
          database.auditLog.count({
            where: {
              entityType: 'report_period',
              entityId: period.id,
              action: 'report_period.archived',
            },
          }),
        ).resolves.toBe(1);
        await expect(
          repository.archiveWithAudit(period.id + 1_000_000, 1),
        ).resolves.toEqual({ status: 'not_found' });
      } finally {
        await removePeriodsInYears([2093]);
      }
    });

    it('does not report an audit foreign key failure on delete as PERIOD_IN_USE', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      await removePeriodsInYears([2092]);

      try {
        const period = await database.reportPeriod.create({
          data: {
            name: 'Năm 2092 - Quý 1',
            cycleTypeId: quarterly,
            startDate: day('2092-01-01'),
            endDate: day('2092-03-31'),
            submissionDeadline: endOfDay('2092-03-31'),
          },
        });

        // A missing actor fails the audit_logs actor foreign key (P2003).
        const error: unknown = await app
          .get(ReportPeriodsRepository)
          .deleteWithAudit(period.id, 2_000_000_000)
          .catch((caught: unknown) => caught);
        expect(error).toMatchObject({ code: 'P2003' });
        await expect(
          database.reportPeriod.count({ where: { id: period.id } }),
        ).resolves.toBe(1);
      } finally {
        await removePeriodsInYears([2092]);
      }
    });

    it('refuses to delete a period that has a report', async () => {
      const database = prisma();
      const quarterly = await cycleId('quarterly');
      await removePeriodsInYears([2098]);
      const business = await createBusiness(
        'Period In Use Business',
        quarterly,
      );

      try {
        const period = await database.reportPeriod.create({
          data: {
            name: 'Năm 2098 - Quý 1',
            cycleTypeId: quarterly,
            startDate: day('2098-01-01'),
            endDate: day('2098-03-31'),
            submissionDeadline: endOfDay('2098-03-31'),
          },
        });
        await database.report.create({
          data: { businessId: business.id, periodId: period.id },
        });

        await expect(
          app.get(ReportPeriodsRepository).deleteWithAudit(period.id, 1),
        ).resolves.toEqual({ status: 'in_use', reportCount: 1 });
        await expect(
          database.reportPeriod.count({ where: { id: period.id } }),
        ).resolves.toBe(1);
        await expect(
          database.auditLog.count({
            where: { entityType: 'report_period', entityId: period.id },
          }),
        ).resolves.toBe(0);
      } finally {
        await removePeriodsInYears([2098]);
        await database.business.delete({ where: { id: business.id } });
      }
    });

    it('matches period names exactly even with LIKE metacharacters', async () => {
      const database = prisma();
      const [supplementary, monthly] = await Promise.all([
        cycleId('supplementary'),
        cycleId('monthly'),
      ]);
      const name = 'Đợt 50% _test\\x';
      await removePeriodsInYears([2089]);

      try {
        const repository = app.get(ReportPeriodsRepository);
        const existing = savedPeriod(
          await repository.createWithAudit(
            {
              name,
              cycleTypeId: supplementary,
              isSupplementary: true,
              startDate: day('2089-03-01'),
              endDate: day('2089-03-31'),
              submissionDeadline: endOfDay('2089-03-31'),
            },
            1,
          ),
        );
        const probe = (candidateName: string) =>
          repository.findConflicts(database, {
            cycleTypeId: monthly,
            isSupplementary: false,
            startDate: day('2089-05-01'),
            endDate: day('2089-05-31'),
            name: candidateName,
          });

        for (const sameName of [name, 'ĐỢT 50% _TEST\\X', ` ${name} `]) {
          await expect(probe(sameName), sameName).resolves.toEqual([
            { id: existing.id, name, reason: 'name' },
          ]);
        }
        for (const patternOnly of [
          'Đợt 50X Xtest\\x',
          'Đợt 50abc test\\x',
          'Đợt 50% _testx',
        ]) {
          await expect(probe(patternOnly), patternOnly).resolves.toEqual([]);
        }
      } finally {
        await removePeriodsInYears([2089]);
      }
    });

    it('lists only open supplementary periods for a business without a cycle', async () => {
      const database = prisma();
      const [supplementary, monthly] = await Promise.all([
        cycleId('supplementary'),
        cycleId('monthly'),
      ]);
      await removePeriodsInYears([2088]);
      const business = await createBusiness(
        'Eligibility No Cycle Business',
        null,
      );
      const period = (
        name: string,
        cycleTypeId: number,
        startDate: string,
        endDate: string,
        archived = false,
      ) =>
        database.reportPeriod.create({
          data: {
            name,
            cycleTypeId,
            startDate: day(startDate),
            endDate: day(endDate),
            submissionDeadline: endOfDay(endDate),
            ...(archived ? { archivedAt: day('2088-06-02') } : {}),
          },
        });

      try {
        const openSupplementary = await period(
          'Eligibility 2088 supplementary open',
          supplementary,
          '2088-06-01',
          '2088-06-30',
        );
        const fixtures = [
          openSupplementary,
          await period(
            'Eligibility 2088 supplementary closed',
            supplementary,
            '2088-01-01',
            '2088-01-31',
          ),
          await period(
            'Eligibility 2088 supplementary archived',
            supplementary,
            '2088-06-02',
            '2088-06-30',
            true,
          ),
          await period(
            'Eligibility 2088 monthly open',
            monthly,
            '2088-06-01',
            '2088-06-30',
          ),
        ];
        const reports = app.get(ReportsRepository);
        const now = new Date('2088-06-15T10:00:00+07:00');
        const listed = await reports.listSetupPeriods({
          businessId: business.id,
          cycleScope: cycleScopeWhere(
            business.reportCycleTypeId,
            await reports.findReportedCyclesByYear(business.id),
          ),
          includeClosed: false,
          now,
          calendarDate: reportCalendarDate(now),
        });
        const fixtureIds = new Set(fixtures.map((fixture) => fixture.id));

        expect(
          listed
            .filter((item) => fixtureIds.has(item.id))
            .map((item) => item.id),
        ).toEqual([openSupplementary.id]);
      } finally {
        await removePeriodsInYears([2088]);
        await database.business.delete({ where: { id: business.id } });
      }
    });

    it('lists reported-year cycles and the current cycle for other years', async () => {
      const database = prisma();
      const [quarterly, monthly] = await Promise.all([
        cycleId('quarterly'),
        cycleId('monthly'),
      ]);
      await removePeriodsInYears([2095, 2096]);
      const business = await createBusiness(
        'Eligibility Cycle Change Business',
        monthly,
      );
      const period = (
        name: string,
        cycleTypeId: number,
        startDate: string,
        endDate: string,
      ) =>
        database.reportPeriod.create({
          data: {
            name,
            cycleTypeId,
            startDate: day(startDate),
            endDate: day(endDate),
            submissionDeadline: endOfDay(endDate),
          },
        });

      try {
        const quarter1Of2095 = await period(
          'Năm 2095 - Quý 1',
          quarterly,
          '2095-01-01',
          '2095-03-31',
        );
        const quarter2Of2095 = await period(
          'Năm 2095 - Quý 2',
          quarterly,
          '2095-04-01',
          '2095-06-30',
        );
        const month1Of2095 = await period(
          'Năm 2095 - Tháng 01',
          monthly,
          '2095-01-01',
          '2095-01-31',
        );
        const month1Of2096 = await period(
          'Năm 2096 - Tháng 01',
          monthly,
          '2096-01-01',
          '2096-01-31',
        );
        const quarter1Of2096 = await period(
          'Năm 2096 - Quý 1',
          quarterly,
          '2096-01-01',
          '2096-03-31',
        );
        await database.report.create({
          data: { businessId: business.id, periodId: quarter1Of2095.id },
        });

        const reports = app.get(ReportsRepository);
        const now = new Date('2097-06-01T10:00:00+07:00');
        const listed = await reports.listSetupPeriods({
          businessId: business.id,
          cycleScope: cycleScopeWhere(
            business.reportCycleTypeId,
            await reports.findReportedCyclesByYear(business.id),
          ),
          includeClosed: true,
          now,
          calendarDate: reportCalendarDate(now),
        });
        const fixtureIds = new Set(
          [
            quarter1Of2095,
            quarter2Of2095,
            month1Of2095,
            month1Of2096,
            quarter1Of2096,
          ].map((fixture) => fixture.id),
        );

        expect(
          listed
            .filter((item) => fixtureIds.has(item.id))
            .map((item) => item.id)
            .sort((a, b) => a - b),
        ).toEqual(
          [quarter1Of2095.id, quarter2Of2095.id, month1Of2096.id].sort(
            (a, b) => a - b,
          ),
        );
      } finally {
        await removePeriodsInYears([2095, 2096]);
        await database.business.delete({ where: { id: business.id } });
      }
    });

    it('enforces the report cycle month count CHECK constraint', async () => {
      const database = prisma();
      await expect(
        database.reportCycleType.findUniqueOrThrow({
          where: { code: 'supplementary' },
          select: { monthCount: true },
        }),
      ).resolves.toEqual({ monthCount: null });

      // CHECK constraints run before ON CONFLICT, so the existing code does not mask them.
      await expect(
        database.$executeRaw`INSERT INTO report_cycle_types (code, name, month_count, updated_at)
          VALUES ('monthly', 'Invalid month count', 5, now())
          ON CONFLICT (code) DO NOTHING`,
      ).rejects.toThrow(/report_cycle_types_month_count_check/);
      await expect(
        database.$executeRaw`INSERT INTO report_cycle_types (code, name, month_count, updated_at)
          VALUES ('monthly', 'Valid month count', 6, now())
          ON CONFLICT (code) DO NOTHING`,
      ).resolves.toBe(0);
    });
  });

  function prisma(): PrismaService {
    return app.get(PrismaService);
  }

  afterAll(async () => {
    await app.close();
  });
});
