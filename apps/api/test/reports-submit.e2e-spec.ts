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

const signingSecret = 'reports-submit-test-signing-key';
const now = new Date('2026-11-22T18:00:00.000Z');
const incompleteProgress = [
  { stepKey: 'general_production', status: 'completed' },
  { stepKey: 'environment_eco_industrial', status: 'draft' },
  { stepKey: 'wastewater_reuse', status: 'completed' },
  { stepKey: 'solid_waste', status: 'completed' },
  { stepKey: 'byproduct_exchange', status: 'completed' },
  { stepKey: 'emissions', status: 'completed' },
] as const;

const prisma = {
  report: { findUnique: vi.fn() },
};
const sessions = { verify: vi.fn() };

class SubmitTestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: SubmitTestInfrastructure,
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

class SubmitTestModule {}
const testModule: DynamicModule = {
  module: SubmitTestModule,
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

describe('POST /api/reports/:reportId/submit', () => {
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
    sessions.verify.mockResolvedValue({
      id: 42,
      role: 'officer',
      status: 'active',
      businessId: null,
    });
    prisma.report.findUnique.mockResolvedValue({
      id: 303,
      status: 'draft',
      version: 1,
      period: {
        name: 'Báo cáo năm 2026',
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
        submissionDeadline: new Date('2026-12-31T23:59:59.000Z'),
        archivedAt: null,
      },
      stepProgress: incompleteProgress,
    });
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
  });

  function submit(role = 'officer', body: object = { confirmation: true }) {
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      businessId: null,
    });
    return request(app.getHttpServer())
      .post('/api/reports/303/submit')
      .set('Authorization', `Bearer ${token}`)
      .set('If-Match', '"1"')
      .send(body);
  }

  it('requires authentication', async () => {
    await request(app.getHttpServer())
      .post('/api/reports/303/submit')
      .set('If-Match', '"1"')
      .send({ confirmation: true })
      .expect(401);
    expect(prisma.report.findUnique).not.toHaveBeenCalled();
  });

  it.each(['admin', 'viewer'])('forbids %s', async (role) => {
    await submit(role).expect(403);
    expect(prisma.report.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an invalid confirmation body before reading the report', async () => {
    const response = await submit('officer', {
      confirmation: false,
    }).expect(400);

    expect(response.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(prisma.report.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a missing If-Match before reading the report', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/reports/303/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({ confirmation: true })
      .expect(428);

    expect(response.body).toMatchObject({
      error: { code: 'PRECONDITION_REQUIRED' },
    });
    expect(prisma.report.findUnique).not.toHaveBeenCalled();
  });

  it('returns ordered readiness issues without attempting a write', async () => {
    const response = await submit().expect(409);

    expect(response.body).toMatchObject({
      error: {
        code: 'REPORT_NOT_READY',
        details: {
          issues: [
            {
              path: 'steps.environment-eco-industrial',
              message: 'Bước này chưa hoàn thành.',
            },
          ],
        },
      },
    });
  });
});
