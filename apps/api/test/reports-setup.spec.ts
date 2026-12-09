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

import type { Prisma } from '../src/generated/prisma/client.js';
import { LoggerModule } from '../src/infrastructure/logger/logger.module.js';
import { EmailDeliveryService } from '../src/infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '../src/infrastructure/mail/mail-template.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { ReportsMapper } from '../src/modules/reports/reports.mapper.js';
import { ReportsModule } from '../src/modules/reports/reports.module.js';
import { SESSION_VERIFIER } from '../src/shared/auth/session-verifier.js';
import { SharedModule } from '../src/shared/shared.module.js';

const now = new Date('2026-07-01T00:00:00+07:00');
const signingSecret = 'reports-setup-test-signing-key';
const business = {
  id: 101,
  name: 'Company A',
  taxCode: '0101234567',
  reportCycleTypeId: 6,
};
const otherBusiness = {
  id: 202,
  name: 'Company B',
  taxCode: '0201234567',
  reportCycleTypeId: 7,
};
const period = {
  id: 301,
  name: '2026 H2',
  startDate: new Date('2026-07-01'),
  endDate: new Date('2026-12-31'),
  archivedAt: null,
  submissionDeadline: new Date('2026-12-31T16:59:59.999Z'),
  cycleType: { code: 'semi_annual' as const },
  reports: [],
};
const supplementaryPeriod = {
  ...period,
  id: 302,
  name: 'Bổ sung 2026',
  startDate: new Date('2026-06-15'),
  endDate: new Date('2026-07-15'),
  submissionDeadline: new Date('2026-07-15T16:59:59.999Z'),
  cycleType: { code: 'supplementary' as const },
};
const supplementaryScope = { cycleType: { is: { code: 'supplementary' } } };

const prisma = {
  user: { findFirst: vi.fn() },
  business: { findFirst: vi.fn(), findMany: vi.fn() },
  reportPeriod: { findMany: vi.fn() },
  report: { findMany: vi.fn() },
  $transaction: vi.fn(),
};
const sessions = { verify: vi.fn() };

class SetupTestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: SetupTestInfrastructure,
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

class SetupTestModule {}
const testModule: DynamicModule = {
  module: SetupTestModule,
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

describe('ReportsMapper period status', () => {
  it.each([
    ['archived', { archivedAt: now, submissionDeadline: null }],
    ['configuration_required', { submissionDeadline: null }],
    ['upcoming', { startDate: new Date('2026-07-02') }],
  ])(
    'classifies %s using persisted metadata and the reporting day',
    (status, overrides) => {
      const mapper = new ReportsMapper();
      expect(
        mapper.toSetupPeriod({ ...period, ...overrides }, now),
      ).toMatchObject({ status });
    },
  );
});

describe('GET /api/reports/setup', () => {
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
    }).sign({ sub: 42, sid: 9, role: 'admin', iat: now.getTime() / 1000 });
  });

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(Date, 'now').mockReturnValue(now.getTime());
    prisma.user.findFirst.mockResolvedValue({ business });
    prisma.business.findFirst.mockImplementation(
      ({ where }: Prisma.BusinessFindFirstArgs) =>
        where?.id === business.id ? business : null,
    );
    prisma.business.findMany.mockResolvedValue([business, otherBusiness]);
    prisma.reportPeriod.findMany.mockResolvedValue([period]);
    prisma.report.findMany.mockResolvedValue([]);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
  });

  function setup(role?: string, query = '') {
    const call = request(app.getHttpServer()).get(`/api/reports/setup${query}`);
    if (!role) return call;
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      businessId: otherBusiness.id,
    });
    return call.set('Authorization', `Bearer ${token}`);
  }

  it('requires authentication', async () => {
    await setup().expect(401);
    expect(prisma.business.findMany).not.toHaveBeenCalled();
  });

  it.each(['viewer'])('forbids the %s role', async (role) => {
    await setup(role).expect(403);
    expect(prisma.business.findMany).not.toHaveBeenCalled();
  });

  it('validates the setup query before reading any options', async () => {
    await setup('officer', '?businessId=0')
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
      });
    expect(prisma.business.findFirst).not.toHaveBeenCalled();
  });

  it.each(['admin', 'officer', 'data_entry'])(
    'lists non-deleted businesses for %s before selection',
    async (role) => {
      const response = await setup(role).expect(200);
      expect(response.body).toEqual({
        data: {
          businesses: [
            { id: 101, name: 'Company A', taxCode: '0101234567' },
            { id: 202, name: 'Company B', taxCode: '0201234567' },
          ],
          periods: [],
        },
      });
      expect(prisma.business.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null },
        }),
      );
      expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
    },
  );

  it('returns one business and its configured periods after staff selection', async () => {
    const response = await setup('data_entry', '?businessId=101').expect(200);
    expect(response.body).toEqual({
      data: {
        businesses: [{ id: 101, name: 'Company A', taxCode: '0101234567' }],
        periods: [
          {
            id: 301,
            name: '2026 H2',
            cycleType: 'biannual',
            startDate: '2026-07-01',
            endDate: '2026-12-31',
            submissionDeadline: '2026-12-31T16:59:59.999Z',
            status: 'open',
            archivedAt: null,
            report: null,
          },
        ],
      },
    });
    expect(prisma.business.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 101, deletedAt: null },
      }),
    );
    expect(prisma.business.findMany).not.toHaveBeenCalled();
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing or deleted staff selection', async () => {
    await setup('officer', '?businessId=999').expect(404);
    expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
  });

  it('returns only supplementary periods when the selected business has no cycle', async () => {
    prisma.business.findFirst.mockResolvedValue({
      ...business,
      reportCycleTypeId: null,
    });
    prisma.reportPeriod.findMany.mockResolvedValue([supplementaryPeriod]);
    const response = await setup('officer', '?businessId=101').expect(200);
    expect(response.body).toMatchObject({
      data: {
        businesses: [{ id: 101, name: 'Company A', taxCode: '0101234567' }],
        periods: [{ id: 302, cycleType: 'supplementary', status: 'open' }],
      },
    });
    expect(response.body.data.periods).toHaveLength(1);
    expect(prisma.reportPeriod.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: [{ OR: [supplementaryScope] }],
        }),
      }),
    );
  });

  it('shows a business its open recurring period and an open supplementary period', async () => {
    prisma.reportPeriod.findMany.mockResolvedValue([
      period,
      supplementaryPeriod,
    ]);
    const response = await setup('business').expect(200);
    expect(response.body).toMatchObject({
      data: {
        periods: [
          { id: 301, cycleType: 'biannual', status: 'open' },
          { id: 302, cycleType: 'supplementary', status: 'open' },
        ],
      },
    });
    expect(prisma.report.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: expect.objectContaining({ businessId: 101 }),
      }),
    );
    expect(prisma.reportPeriod.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: {
          archivedAt: null,
          startDate: { lte: new Date('2026-07-01') },
          submissionDeadline: { gte: now },
          AND: [{ OR: [supplementaryScope, { cycleTypeId: 6 }] }],
        },
      }),
    );
  });

  it('keeps the reported cycle for a past year after the business switched cycles', async () => {
    prisma.report.findMany.mockResolvedValue([
      { period: { startDate: new Date('2025-10-01'), cycleTypeId: 3 } },
    ]);
    await setup('data_entry', '?businessId=101').expect(200);
    const year2025 = {
      gte: new Date('2025-01-01T00:00:00.000Z'),
      lt: new Date('2026-01-01T00:00:00.000Z'),
    };
    expect(prisma.reportPeriod.findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: [
            {
              OR: [
                supplementaryScope,
                { cycleTypeId: { in: [3] }, startDate: year2025 },
                { cycleTypeId: 6, NOT: [{ startDate: year2025 }] },
              ],
            },
          ],
        }),
      }),
    );
  });

  it('uses the persisted user business instead of query or session business IDs', async () => {
    const response = await setup('business', '?businessId=202').expect(200);
    expect(response.body).toMatchObject({
      data: { businesses: [{ id: 101 }], periods: [{ id: 301 }] },
    });
    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 42, role: 'business' }),
      }),
    );
    expect(prisma.business.findFirst).not.toHaveBeenCalled();
    expect(prisma.business.findMany).not.toHaveBeenCalled();
  });

  it('does not fall back to a supplied ID when the user has no business', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await setup('business', '?businessId=202').expect(404);
    expect(prisma.business.findFirst).not.toHaveBeenCalled();
    expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
  });

  it.each([
    ['business', { gte: now }],
    ['officer', { not: null }],
  ])(
    'queries eligible periods only for %s and bounds report projections',
    async (role, deadline) => {
      await setup(role, '?businessId=101').expect(200);
      expect(prisma.reportPeriod.findMany).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          where: {
            archivedAt: null,
            startDate: { lte: new Date('2026-07-01') },
            submissionDeadline: deadline,
            AND: [{ OR: [supplementaryScope, { cycleTypeId: 6 }] }],
          },
          select: {
            id: true,
            name: true,
            startDate: true,
            endDate: true,
            archivedAt: true,
            submissionDeadline: true,
            cycleType: { select: { code: true } },
            reports: {
              where: { businessId: 101 },
              take: 1,
              select: {
                id: true,
                status: true,
                version: true,
                stepProgress: { select: { stepKey: true, status: true } },
              },
            },
          },
        }),
      );
    },
  );

  it('returns staff history as closed and keeps a period open at its exact deadline', async () => {
    prisma.reportPeriod.findMany.mockResolvedValue([
      { ...period, submissionDeadline: now },
      {
        ...period,
        id: 302,
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-06-30'),
        submissionDeadline: new Date(now.getTime() - 1),
      },
    ]);
    const response = await setup('officer', '?businessId=101').expect(200);
    expect(response.body).toMatchObject({
      data: {
        periods: [
          { id: 301, status: 'open' },
          { id: 302, status: 'closed' },
        ],
      },
    });
  });

  const completedProgress = [
    { stepKey: 'emissions', status: 'completed' },
    { stepKey: 'solid_waste', status: 'completed' },
    { stepKey: 'general_production', status: 'completed' },
    { stepKey: 'byproduct_exchange', status: 'completed' },
    { stepKey: 'environment_eco_industrial', status: 'completed' },
    { stepKey: 'wastewater_reuse', status: 'completed' },
  ];

  it('maps a report summary in UI order and does not expose form data', async () => {
    prisma.reportPeriod.findMany.mockResolvedValue([
      {
        ...period,
        reports: [
          {
            id: 501,
            status: 'draft',
            version: 4,
            productionInfo: { businessSector: 'Private' },
            stepProgress: completedProgress.map((step) =>
              step.stepKey === 'wastewater_reuse'
                ? { ...step, status: 'draft', draftData: { flowRate: 42 } }
                : step,
            ),
          },
        ],
      },
    ]);
    const response = await setup('business').expect(200);
    expect(response.body.data.periods[0].report).toEqual({
      id: 501,
      status: 'draft',
      version: 4,
      currentStep: 'wastewater-reuse',
      completedSteps: [
        'general-production',
        'environment-eco-industrial',
        'solid-waste',
        'byproduct-exchange',
        'emissions',
      ],
    });
  });

  it('returns null for currentStep when all six steps are complete', async () => {
    prisma.reportPeriod.findMany.mockResolvedValue([
      {
        ...period,
        reports: [
          {
            id: 501,
            status: 'under_review',
            version: 5,
            stepProgress: completedProgress,
          },
        ],
      },
    ]);
    const response = await setup('business').expect(200);
    expect(response.body.data.periods[0].report).toMatchObject({
      status: 'under_review',
      currentStep: null,
      completedSteps: expect.arrayContaining(['wastewater-reuse', 'emissions']),
    });
    expect(response.body.data.periods[0].report.completedSteps).toHaveLength(6);
  });

  it('fails closed when an existing report has missing progress', async () => {
    prisma.reportPeriod.findMany.mockResolvedValue([
      {
        ...period,
        reports: [
          { id: 501, status: 'approved', version: 5, stepProgress: [] },
        ],
      },
    ]);
    const response = await setup('business').expect(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_SERVER_ERROR', message: expect.any(String) },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
