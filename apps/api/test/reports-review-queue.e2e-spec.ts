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

import { reportReviewQueueResponseSchema } from '@ecopark-hub/api-contract';

import { LoggerModule } from '../src/infrastructure/logger/logger.module.js';
import { EmailDeliveryService } from '../src/infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '../src/infrastructure/mail/mail-template.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { ReportsModule } from '../src/modules/reports/reports.module.js';
import { SESSION_VERIFIER } from '../src/shared/auth/session-verifier.js';
import { SharedModule } from '../src/shared/shared.module.js';

const signingSecret = 'reports-review-queue-test-signing-key';
const prisma = {
  $queryRaw: vi.fn(),
  auditLog: { findMany: vi.fn() },
};
const sessions = { verify: vi.fn() };

const queueRow = {
  id: 12,
  version: 7,
  status: 'under_review',
  submittedAt: new Date('2026-11-08T16:40:00.000Z'),
  businessId: 14,
  businessName: 'Công ty A',
  zoneId: 2,
  zoneName: 'KCN Hòa Khánh',
  periodId: 5,
  periodName: 'Quý IV/2026',
  periodStartDate: new Date('2026-10-01T00:00:00.000Z'),
  cycleType: 'quarterly',
  submittedById: 62,
  submittedByFullName: 'Trần Minh Quân',
};

class ReviewQueueTestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: ReviewQueueTestInfrastructure,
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

class ReviewQueueTestModule {}
const testModule: DynamicModule = {
  module: ReviewQueueTestModule,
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

describe('GET /api/reports/review-queue', () => {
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
    prisma.$queryRaw
      .mockResolvedValueOnce([queueRow])
      .mockResolvedValueOnce([{ count: BigInt(1) }]);
    prisma.auditLog.findMany.mockResolvedValue([
      { entityId: 12, actor: { id: 42, fullName: 'Nguyễn Văn A' } },
    ]);
  });

  afterAll(async () => {
    await app?.close();
  });

  function queue(role?: string, query = '') {
    const call = request(app.getHttpServer()).get(
      `/api/reports/review-queue${query}`,
    );
    if (!role) return call;
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      businessId: null,
    });
    return call.set('Authorization', `Bearer ${token}`);
  }

  it('requires authentication', async () => {
    await queue().expect(401);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it.each(['business', 'data_entry', 'viewer'])(
    'forbids the %s role',
    async (role) => {
      await queue(role).expect(403);
      expect(prisma.$queryRaw).not.toHaveBeenCalled();
    },
  );

  it.each(['admin', 'officer'])(
    'returns the contract envelope for %s',
    async (role) => {
      const response = await queue(
        role,
        '?page=1&limit=5&search=quarterly&businessId=14&submittedFrom=2026-11-01T00%3A00%3A00.000Z&submittedTo=2026-11-30T23%3A59%3A59.999Z',
      ).expect(200);

      expect(
        reportReviewQueueResponseSchema.parse(response.body),
      ).toMatchObject({
        data: {
          items: [
            {
              id: 12,
              status: 'under_review',
            },
          ],
        },
        meta: { pagination: { page: 1, limit: 5, total: 1 } },
      });
    },
  );

  it.each([
    '?page=0',
    '?limit=101',
    '?businessId=0',
    '?submittedFrom=not-a-date',
    '?unknown=value',
  ])('rejects invalid query %s before reading reports', async (query) => {
    await queue('officer', query).expect(400);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('documents the route, filters, and lightweight response in Swagger', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().addBearerAuth().build(),
    );
    const operation = document.paths['/api/reports/review-queue']?.get;

    expect(operation).toMatchObject({
      responses: {
        '200': {
          content: { 'application/json': { schema: expect.any(Object) } },
        },
        '401': expect.any(Object),
        '403': expect.any(Object),
      },
    });
    expect(operation?.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'page', in: 'query' }),
        expect.objectContaining({ name: 'limit', in: 'query' }),
        expect.objectContaining({ name: 'search', in: 'query' }),
        expect.objectContaining({ name: 'businessId', in: 'query' }),
        expect.objectContaining({ name: 'submittedFrom', in: 'query' }),
        expect.objectContaining({ name: 'submittedTo', in: 'query' }),
      ]),
    );
    expect(document.components?.schemas).toMatchObject({
      ReportReviewQueueResponseDto: expect.any(Object),
    });
  });
});
