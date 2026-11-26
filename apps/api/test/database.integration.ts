import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/app.js';
import { AuditLogService } from '../src/infrastructure/audit/audit-log.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { AccountTokensRepository } from '../src/modules/account-tokens/account-tokens.repository.js';
import { PasswordService } from '../src/modules/auth/password.service.js';
import { BusinessesRepository } from '../src/modules/businesses/businesses.repository.js';
import { PortalRepository } from '../src/modules/portal/portal.repository.js';
import { ReportsRepository } from '../src/modules/reports/reports.repository.js';
import { lockBusinessRow } from '../src/shared/report-periods/cycle-change.js';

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
    expect(zones).toBe(2);
    expect(options).toBeGreaterThan(0);
    expect(seedAdmins).toBe(1);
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
      await expect(change).rejects.toMatchObject({
        code: 'CYCLE_LOCKED_FOR_YEAR',
        details: { year: 2091, changeAllowedFrom: '2092-01-01' },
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

  function prisma(): PrismaService {
    return app.get(PrismaService);
  }

  afterAll(async () => {
    await app.close();
  });
});
