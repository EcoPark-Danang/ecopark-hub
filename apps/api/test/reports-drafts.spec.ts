import type { DynamicModule, INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { Prisma } from '../src/generated/prisma/client.js';
import { LoggerModule } from '../src/infrastructure/logger/logger.module.js';
import { EmailDeliveryService } from '../src/infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '../src/infrastructure/mail/mail-template.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { ReportsModule } from '../src/modules/reports/reports.module.js';
import { SESSION_VERIFIER } from '../src/shared/auth/session-verifier.js';
import { SharedModule } from '../src/shared/shared.module.js';

const signingSecret = 'reports-drafts-test-signing-key';
const now = new Date('2026-11-19T17:00:00Z');
const input = { businessId: 101, periodId: 202 };
const business = {
  id: 101,
  name: 'Company A',
  taxCode: '0123',
  reportCycleTypeId: 6,
};
const progress = [
  { stepKey: 'general_production', status: 'draft' },
  { stepKey: 'environment_eco_industrial', status: 'draft' },
  { stepKey: 'wastewater_reuse', status: 'draft' },
  { stepKey: 'solid_waste', status: 'draft' },
  { stepKey: 'byproduct_exchange', status: 'draft' },
  { stepKey: 'emissions', status: 'draft' },
] as const;
const report = { id: 303, status: 'draft', version: 1, stepProgress: progress };

// Eligibility runs inside the draft transaction after the business row lock.
const transaction = {
  $queryRaw: vi.fn(),
  business: { findUnique: vi.fn() },
  reportPeriod: { findFirst: vi.fn() },
  report: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
  auditLog: { create: vi.fn() },
};
const prisma = {
  user: { findFirst: vi.fn() },
  business: { findFirst: vi.fn() },
  reportPeriod: { findFirst: vi.fn() },
  report: { findUnique: vi.fn(), findMany: vi.fn() },
  $transaction: vi.fn(),
};
const sessions = { verify: vi.fn() };

class DraftsTestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: DraftsTestInfrastructure,
  global: true,
  providers: [
    { provide: PrismaService, useValue: prisma },
    { provide: SESSION_VERIFIER, useValue: sessions },
    { provide: EmailDeliveryService, useValue: {} },
    { provide: MailTemplateService, useValue: {} },
  ],
  exports: [
    PrismaService,
    SESSION_VERIFIER,
    EmailDeliveryService,
    MailTemplateService,
  ],
};

class DraftsTestModule {}
const testModule: DynamicModule = {
  module: DraftsTestModule,
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      skipProcessEnv: true,
      load: [
        () => ({
          AUTH_ACCESS_SECRET: signingSecret,
          AUTH_ACCESS_TTL_SECONDS: 900,
          LOGGER_LEVEL: 'fatal',
        }),
      ],
    }),
    LoggerModule.forRoot(),
    SharedModule,
    testInfrastructure,
    ReportsModule,
  ],
};

describe('POST /api/reports/drafts', () => {
  let app: INestApplication<App>;
  let token: string;

  beforeAll(async () => {
    app = await NestFactory.create<INestApplication<App>>(testModule, {
      logger: false,
      abortOnError: false,
    });
    app.setGlobalPrefix('api');
    await app.init();
    token = new JwtService({
      secret: signingSecret,
      signOptions: { expiresIn: 900 },
    }).sign({ sub: 42, sid: 9, iat: now.getTime() / 1000 });
  });

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(Date, 'now').mockReturnValue(now.getTime());
    prisma.user.findFirst.mockResolvedValue({ business });
    prisma.business.findFirst.mockResolvedValue(business);
    transaction.$queryRaw.mockResolvedValue([{ id: business.id }]);
    transaction.business.findUnique.mockResolvedValue({
      reportCycleTypeId: business.reportCycleTypeId,
    });
    transaction.reportPeriod.findFirst.mockResolvedValue({
      id: input.periodId,
    });
    transaction.report.findMany.mockResolvedValue([]);
    prisma.$transaction.mockImplementation(
      (run: (tx: typeof transaction) => unknown) => run(transaction),
    );
    transaction.report.findUnique.mockResolvedValue(null);
    transaction.report.create.mockResolvedValue(report);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
  });

  function create(role?: string, body: object = input) {
    const call = request(app.getHttpServer())
      .post('/api/reports/drafts')
      .send(body);
    if (!role) return call;
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      businessId: 999,
    });
    return call.set('Authorization', `Bearer ${token}`);
  }

  it('requires authentication', async () => {
    await create().expect(401);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it.each(['viewer'])('forbids %s', async (role) => {
    await create(role).expect(403);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it.each([
    { businessId: 101 },
    { ...input, periodId: '202' },
    { ...input, businessId: 0 },
    { ...input, status: 'approved' },
  ])('rejects invalid payload %j', async (body) => {
    const response = await create('officer', body).expect(400);
    expect(response.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a business actor targeting another business before period or report lookup', async () => {
    const response = await create('business', {
      ...input,
      businessId: 999,
    }).expect(409);
    expect(response.body).toMatchObject({
      error: { code: 'REPORT_BUSINESS_CONTEXT_MISMATCH' },
    });
    expect(prisma.business.findFirst).not.toHaveBeenCalled();
    expect(prisma.reportPeriod.findFirst).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('derives the business for a business actor when the request omits businessId', async () => {
    await create('business', { periodId: input.periodId }).expect(201);
    expect(transaction.report.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessId_periodId: input },
      }),
    );
    expect(transaction.report.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ businessId: business.id }),
      }),
    );
  });

  it('returns 404 for a missing staff selection', async () => {
    prisma.business.findFirst.mockResolvedValue(null);
    const response = await create('officer').expect(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
    expect(prisma.business.findFirst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { id: input.businessId, deletedAt: null },
      }),
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('opens a supplementary period for a business with no cycle', async () => {
    prisma.user.findFirst.mockResolvedValue({
      business: { ...business, reportCycleTypeId: null },
    });
    transaction.business.findUnique.mockResolvedValue({
      reportCycleTypeId: null,
    });
    await create('business').expect(201);
    expect(transaction.reportPeriod.findFirst).toHaveBeenCalledExactlyOnceWith({
      where: {
        id: 202,
        archivedAt: null,
        startDate: { lte: new Date('2026-11-20') },
        submissionDeadline: { gte: now },
        AND: [{ OR: [{ cycleType: { is: { code: 'supplementary' } } }] }],
      },
      select: { id: true },
    });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('rejects an ineligible period for a business with no cycle', async () => {
    prisma.business.findFirst.mockResolvedValue({
      ...business,
      reportCycleTypeId: null,
    });
    transaction.business.findUnique.mockResolvedValue({
      reportCycleTypeId: null,
    });
    transaction.reportPeriod.findFirst.mockResolvedValue(null);
    const response = await create('officer').expect(409);
    expect(response.body).toMatchObject({
      error: { code: 'PERIOD_NOT_ELIGIBLE' },
    });
    expect(transaction.report.create).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it.each([
    ['business', { gte: now }],
    ['admin', { not: null }],
    ['data_entry', { not: null }],
    ['officer', { not: null }],
  ])(
    'revalidates the selected period for %s after locking the business row',
    async (role, submissionDeadline) => {
      transaction.reportPeriod.findFirst.mockResolvedValue(null);
      const response = await create(role).expect(409);
      expect(response.body).toMatchObject({
        error: { code: 'PERIOD_NOT_ELIGIBLE' },
      });
      expect(transaction.$queryRaw).toHaveBeenCalledOnce();
      expect(transaction.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        transaction.reportPeriod.findFirst.mock.invocationCallOrder[0] ?? 0,
      );
      expect(
        transaction.reportPeriod.findFirst,
      ).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: 202,
          archivedAt: null,
          startDate: { lte: new Date('2026-11-20') },
          submissionDeadline,
          AND: [
            {
              OR: [
                { cycleType: { is: { code: 'supplementary' } } },
                { cycleTypeId: 6 },
              ],
            },
          ],
        },
        select: { id: true },
      });
      expect(prisma.reportPeriod.findFirst).not.toHaveBeenCalled();
      expect(transaction.report.create).not.toHaveBeenCalled();
      expect(transaction.auditLog.create).not.toHaveBeenCalled();
    },
  );

  it('returns the new summary and creates six empty steps and one audit in the transaction', async () => {
    const response = await create('business').expect(201);
    expect(response.body).toEqual({
      data: {
        id: 303,
        status: 'draft',
        version: 1,
        currentStep: 'general-production',
        completedSteps: [],
      },
    });
    expect(transaction.report.findUnique).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { businessId_periodId: input } }),
    );
    expect(transaction.report.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        data: {
          ...input,
          status: 'draft',
          stepProgress: {
            create: progress.map((step) => ({
              ...step,
              draftData: Prisma.DbNull,
            })),
          },
        },
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        action: 'report.created',
        entityType: 'report',
        entityId: 303,
        actorId: 42,
        metadata: input,
      },
    });
  });

  it.each(['draft', 'rejected'])(
    'resumes a %s report with its existing version and completed steps',
    async (status) => {
      transaction.report.findUnique.mockResolvedValue({
        ...report,
        status,
        version: 8,
        stepProgress: [...progress]
          .reverse()
          .map((step) =>
            step.stepKey === 'wastewater_reuse'
              ? { ...step, draftData: { example: 'saved' } }
              : { ...step, status: 'completed' },
          ),
      });
      const response = await create('data_entry').expect(200);
      expect(response.body).toEqual({
        data: {
          id: 303,
          status,
          version: 8,
          currentStep: 'wastewater-reuse',
          completedSteps: [
            'general-production',
            'environment-eco-industrial',
            'solid-waste',
            'byproduct-exchange',
            'emissions',
          ],
        },
      });
      expect(transaction.report.create).not.toHaveBeenCalled();
      expect(transaction.auditLog.create).not.toHaveBeenCalled();
    },
  );

  it('returns null as currentStep after all steps have completed', async () => {
    transaction.report.findUnique.mockResolvedValue({
      ...report,
      stepProgress: progress.map((step) => ({ ...step, status: 'completed' })),
    });
    const response = await create('officer').expect(200);
    expect(response.body.data).toMatchObject({ currentStep: null });
    expect(response.body.data.completedSteps).toHaveLength(6);
  });

  it.each(['under_review', 'approved', 'overdue'])(
    'rejects immutable %s reports',
    async (status) => {
      transaction.report.findUnique.mockResolvedValue({ ...report, status });
      const response = await create('officer').expect(409);
      expect(response.body).toMatchObject({
        error: { code: 'REPORT_IMMUTABLE' },
      });
      expect(transaction.report.create).not.toHaveBeenCalled();
      expect(transaction.auditLog.create).not.toHaveBeenCalled();
    },
  );

  it.each(['draft', 'approved'])(
    'recovers after a report key collision when the winner is %s',
    async (status) => {
      transaction.report.create.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('unique violation', {
          code: 'P2002',
          clientVersion: 'test',
          meta: {
            modelName: 'Report',
            driverAdapterError: {
              cause: {
                constraint: { fields: ['business_id', 'period_id'] },
                kind: 'UniqueConstraintViolation',
              },
            },
          },
        }),
      );
      prisma.report.findUnique.mockResolvedValue({ ...report, status });
      const response = await create('officer').expect(
        status === 'draft' ? 200 : 409,
      );
      expect(response.body).toMatchObject(
        status === 'draft'
          ? { data: { id: 303 } }
          : { error: { code: 'REPORT_IMMUTABLE' } },
      );
      expect(prisma.report.findUnique).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ where: { businessId_periodId: input } }),
      );
      expect(transaction.report.create).toHaveBeenCalledTimes(1);
      expect(transaction.auditLog.create).not.toHaveBeenCalled();
    },
  );

  it('does not treat another unique constraint failure as a resume', async () => {
    transaction.report.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('unique violation', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: ['report_id', 'step_key'] },
      }),
    );
    const response = await create('officer').expect(409);
    expect(response.body).toMatchObject({ error: { code: 'CONFLICT' } });
    expect(prisma.report.findUnique).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('returns a safe 500 when the transactional audit write fails', async () => {
    transaction.auditLog.create.mockRejectedValueOnce(
      new Error('audit storage unavailable'),
    );
    const response = await create('officer').expect(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_SERVER_ERROR', message: expect.any(String) },
    });
    expect(JSON.stringify(response.body)).not.toContain(
      'audit storage unavailable',
    );
  });

  it('documents the request and both success statuses in Swagger', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    const schema = document.components?.schemas
      ?.CreateReportDraftRequestDto as {
      required?: string[];
      properties?: Record<string, { description?: string }>;
    };

    expect(schema.required).toEqual(['periodId']);
    expect(schema.properties?.businessId?.description).toContain(
      'Optional for business actors',
    );
    expect(schema.properties?.businessId?.description).toContain(
      'Required for staff actors',
    );

    expect(document.paths['/api/reports/drafts']?.post).toMatchObject({
      requestBody: { required: true },
      responses: {
        '200': expect.any(Object),
        '201': expect.any(Object),
        '401': expect.any(Object),
        '409': expect.any(Object),
      },
    });
  });
});
