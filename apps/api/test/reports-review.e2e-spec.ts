import type { DynamicModule, INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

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

import { LoggerModule } from '../src/infrastructure/logger/logger.module.js';
import { EmailDeliveryService } from '../src/infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '../src/infrastructure/mail/mail-template.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { ReportsModule } from '../src/modules/reports/reports.module.js';
import { SESSION_VERIFIER } from '../src/shared/auth/session-verifier.js';
import { SharedModule } from '../src/shared/shared.module.js';

const signingSecret = 'reports-review-test-signing-key';
const prisma = {
  report: { findFirst: vi.fn(), findUnique: vi.fn() },
  $transaction: vi.fn(),
};
const sessions = { verify: vi.fn() };

class ReviewTestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: ReviewTestInfrastructure,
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

class ReviewTestModule {}
const testModule: DynamicModule = {
  module: ReviewTestModule,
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

describe('POST /api/reports/:reportId/review', () => {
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
    }).sign({ sub: 42, sid: 9 });
  });

  beforeEach(() => {
    vi.resetAllMocks();
    sessions.verify.mockResolvedValue({
      id: 42,
      role: 'admin',
      status: 'active',
      businessId: null,
    });
    prisma.report.findFirst.mockResolvedValue({
      id: 303,
      status: 'under_review',
      version: 7,
      submittedById: 99,
    });
    prisma.$transaction.mockImplementation(
      async (run: (transaction: unknown) => Promise<unknown>) =>
        run({
          report: {
            findUnique: vi.fn().mockResolvedValue({ status: 'under_review' }),
            updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          },
          reportStatusHistory: { create: vi.fn().mockResolvedValue({}) },
          auditLog: { create: vi.fn().mockResolvedValue({}) },
        }),
    );
  });

  afterAll(async () => {
    await app?.close();
  });

  function review(role = 'admin', body: object = { decision: 'approved' }) {
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      businessId: null,
    });
    return request(app.getHttpServer())
      .post('/api/reports/303/review')
      .set('Authorization', `Bearer ${token}`)
      .set('If-Match', '"7"')
      .send(body);
  }

  it('requires authentication', async () => {
    await request(app.getHttpServer())
      .post('/api/reports/303/review')
      .set('If-Match', '"7"')
      .send({ decision: 'approved' })
      .expect(401);
    expect(prisma.report.findFirst).not.toHaveBeenCalled();
  });

  it.each(['business', 'viewer'])('forbids %s', async (role) => {
    await review(role).expect(403);
    expect(prisma.report.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a rejection without a conclusion comment before reading', async () => {
    const response = await review('admin', { decision: 'rejected' }).expect(
      400,
    );
    expect(response.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(prisma.report.findFirst).not.toHaveBeenCalled();
  });

  it('requires a quoted If-Match before reading', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/reports/303/review')
      .set('Authorization', `Bearer ${token}`)
      .send({ decision: 'approved' })
      .expect(428);
    expect(response.body).toMatchObject({
      error: { code: 'PRECONDITION_REQUIRED' },
    });
    expect(prisma.report.findFirst).not.toHaveBeenCalled();
  });

  it('forbids a data-entry actor when the report is scoped out', async () => {
    sessions.verify.mockResolvedValue({
      id: 99,
      role: 'data_entry',
      status: 'active',
      businessId: null,
    });
    prisma.report.findFirst.mockResolvedValue(null);
    prisma.report.findUnique.mockResolvedValue({ id: 303 });

    await review('data_entry').expect(403);
    expect(prisma.report.findUnique).toHaveBeenCalledWith({
      where: { id: 303 },
      select: { id: true },
    });
  });

  it('returns a stale-version conflict without opening a mutation', async () => {
    prisma.report.findFirst.mockResolvedValue({
      id: 303,
      status: 'under_review',
      version: 8,
      submittedById: 99,
    });

    const response = await review().expect(412);
    expect(response.body).toMatchObject({
      error: { code: 'REPORT_EDIT_CONFLICT', details: { currentVersion: 8 } },
    });
  });

  it('returns REPORT_STATUS_INVALID for a report outside the review state', async () => {
    prisma.report.findFirst.mockResolvedValue({
      id: 303,
      status: 'approved',
      version: 7,
      submittedById: 99,
    });

    const response = await review().expect(409);
    expect(response.body).toMatchObject({
      error: { code: 'REPORT_STATUS_INVALID' },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it.each(['admin', 'officer', 'data_entry'])(
    'returns the updated detail after a successful %s review',
    async (role) => {
      const detail = {
        id: 303,
        status: 'approved',
        version: 8,
        stepProgress: [
          'general_production',
          'environment_eco_industrial',
          'wastewater_reuse',
          'solid_waste',
          'byproduct_exchange',
          'emissions',
        ].map((stepKey) => ({
          stepKey,
          status: 'draft',
          draftData: null,
          completedAt: null,
          completedById: null,
        })),
        businessId: 101,
        periodId: 202,
        businessSnapshot: null,
        periodSnapshot: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        submittedAt: new Date('2026-01-01T00:00:00.000Z'),
        reviewedById: 42,
        reviewedAt: new Date('2026-01-02T00:00:00.000Z'),
        reviewNote: null,
      };
      prisma.report.findFirst.mockReset();
      prisma.report.findFirst
        .mockResolvedValueOnce({
          id: 303,
          status: 'under_review',
          version: 7,
          submittedById: 99,
        })
        .mockResolvedValueOnce(detail);

      const response = await review(role).expect(201);
      expect(response.body).toMatchObject({
        data: { id: 303, status: 'approved', version: 8 },
      });
      expect(prisma.$transaction).toHaveBeenCalledOnce();
    },
  );
});
