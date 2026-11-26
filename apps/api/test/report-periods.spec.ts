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
import { AuditLogService } from '../src/infrastructure/audit/audit-log.service.js';
import { LoggerModule } from '../src/infrastructure/logger/logger.module.js';
import { EmailDeliveryService } from '../src/infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '../src/infrastructure/mail/mail-template.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import {
  type ReportPeriodRecord,
  ReportPeriodsMapper,
  ReportPeriodsModule,
  statusWhere,
} from '../src/modules/report-periods/index.js';
import { SESSION_VERIFIER } from '../src/shared/auth/session-verifier.js';
import {
  getPeriodStatus,
  reportCalendarDate,
} from '../src/shared/report-periods/period-rules.js';
import { SharedModule } from '../src/shared/shared.module.js';

const now = new Date('2026-07-01T10:00:00+07:00');
const signingSecret = 'report-periods-test-signing-key';

const record: ReportPeriodRecord = {
  id: 12,
  name: 'Năm 2026 - Quý 1',
  startDate: new Date('2026-01-01'),
  endDate: new Date('2026-03-31'),
  submissionDeadline: new Date('2026-03-31T16:59:59.999Z'),
  archivedAt: null,
  archivedById: null,
  createdAt: new Date('2025-12-20T03:00:00.000Z'),
  updatedAt: new Date('2025-12-20T03:00:00.000Z'),
  cycleType: { code: 'semi_annual' },
  archivedBy: null,
  _count: { reports: 0 },
};

const prisma = {
  user: { findFirst: vi.fn() },
  reportPeriod: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
  },
};
const sessions = { verify: vi.fn() };

class TestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: TestInfrastructure,
  global: true,
  providers: [
    { provide: PrismaService, useValue: prisma },
    { provide: SESSION_VERIFIER, useValue: sessions },
    { provide: AuditLogService, useValue: {} },
    { provide: EmailDeliveryService, useValue: {} },
    { provide: MailTemplateService, useValue: {} },
  ],
  exports: [
    PrismaService,
    SESSION_VERIFIER,
    AuditLogService,
    EmailDeliveryService,
    MailTemplateService,
  ],
};

class TestModule {}
const testModule: DynamicModule = {
  module: TestModule,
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
    ReportPeriodsModule,
  ],
};

describe('ReportPeriodsMapper', () => {
  const mapper = new ReportPeriodsMapper();

  it('grants admin the editable-period permissions and maps public fields', () => {
    expect(mapper.toPeriod(record, now, 'admin')).toEqual({
      id: 12,
      name: 'Năm 2026 - Quý 1',
      cycleType: 'biannual',
      startDate: '2026-01-01',
      endDate: '2026-03-31',
      submissionDeadline: '2026-03-31T16:59:59.999Z',
      status: 'closed',
      archivedAt: null,
      archivedBy: null,
      reportCount: 0,
      permissions: {
        canEditSchedule: true,
        canDelete: true,
        canArchive: true,
        canUnarchive: false,
      },
      createdAt: '2025-12-20T03:00:00.000Z',
      updatedAt: '2025-12-20T03:00:00.000Z',
    });
  });

  it('turns every permission off for non-admin roles', () => {
    expect(mapper.toPeriod(record, now, 'officer').permissions).toEqual({
      canEditSchedule: false,
      canDelete: false,
      canArchive: false,
      canUnarchive: false,
    });
  });

  it('derives permissions from report count and archive state', () => {
    const used = { ...record, _count: { reports: 3 } };
    expect(mapper.toPeriod(used, now, 'admin').permissions).toEqual({
      canEditSchedule: false,
      canDelete: false,
      canArchive: true,
      canUnarchive: false,
    });
    const archived = {
      ...record,
      archivedAt: now,
      archivedById: 5,
      archivedBy: { id: 5, fullName: 'Admin A' },
    };
    const mapped = mapper.toPeriod(archived, now, 'admin');
    expect(mapped.status).toBe('archived');
    expect(mapped.archivedBy).toEqual({ id: 5, fullName: 'Admin A' });
    expect(mapped.permissions).toEqual({
      canEditSchedule: false,
      canDelete: true,
      canArchive: false,
      canUnarchive: true,
    });
  });
});

describe('statusWhere', () => {
  type Row = {
    archivedAt: Date | null;
    submissionDeadline: Date | null;
    startDate: Date;
  };

  // Minimal evaluator for the where shapes statusWhere produces.
  function compare(value: Date | null, filter: unknown): boolean {
    if (filter === null) return value === null;
    const operators = filter as Record<string, Date | null>;
    return Object.entries(operators).every(([op, bound]) => {
      if (op === 'not')
        return bound === null ? value !== null : value !== bound;
      if (value === null || bound === null) return false;
      if (op === 'gt') return value > bound;
      if (op === 'gte') return value >= bound;
      if (op === 'lt') return value < bound;
      if (op === 'lte') return value <= bound;
      throw new Error(`unsupported operator ${op}`);
    });
  }

  function matches(where: Prisma.ReportPeriodWhereInput, row: Row): boolean {
    return (
      (where.archivedAt === undefined ||
        compare(row.archivedAt, where.archivedAt)) &&
      (where.submissionDeadline === undefined ||
        compare(row.submissionDeadline, where.submissionDeadline)) &&
      (where.startDate === undefined || compare(row.startDate, where.startDate))
    );
  }

  const deadline = (iso: string) => new Date(`${iso}T23:59:59.999+07:00`);
  const samples: Row[] = [
    {
      archivedAt: now,
      submissionDeadline: deadline('2026-12-31'),
      startDate: new Date('2026-01-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: null,
      startDate: new Date('2026-01-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: null,
      startDate: new Date('2027-01-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: deadline('2027-03-31'),
      startDate: new Date('2027-01-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: deadline('2026-12-31'),
      startDate: new Date('2026-07-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: deadline('2026-07-01'),
      startDate: new Date('2026-07-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: deadline('2026-03-31'),
      startDate: new Date('2026-01-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: new Date(now.getTime() - 1),
      startDate: new Date('2026-06-01'),
    },
    {
      archivedAt: null,
      submissionDeadline: new Date(now.getTime()),
      startDate: new Date('2026-06-01'),
    },
  ];
  const statuses = [
    'archived',
    'configuration_required',
    'upcoming',
    'open',
    'closed',
  ] as const;

  it.each(statuses)(
    '%s agrees with getPeriodStatus for sample rows',
    (status) => {
      const where = statusWhere(status, now);
      for (const row of samples) {
        expect(matches(where, row), JSON.stringify(row)).toBe(
          getPeriodStatus(row, now) === status,
        );
      }
    },
  );

  it('uses the reporting calendar date for startDate bounds', () => {
    expect(statusWhere('open', now)).toMatchObject({
      archivedAt: null,
      startDate: { lte: reportCalendarDate(now) },
      submissionDeadline: { gte: now },
    });
  });
});

describe('report-periods read endpoints', () => {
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
    }).sign({ sub: 42, sid: 9, role: 'viewer', iat: now.getTime() / 1000 });
  });

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(Date, 'now').mockReturnValue(now.getTime());
    prisma.reportPeriod.findMany.mockResolvedValue([record]);
    prisma.reportPeriod.count.mockResolvedValue(1);
    prisma.reportPeriod.findUnique.mockResolvedValue(record);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
  });

  function get(path: string, role?: string) {
    const call = request(app.getHttpServer()).get(`/api/report-periods${path}`);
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
    await get('').expect(401);
  });

  it.each(['', '/stats', '/12'])('forbids business on GET %s', async (path) => {
    await get(path, 'business').expect(403);
    expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
    expect(prisma.reportPeriod.count).not.toHaveBeenCalled();
    expect(prisma.reportPeriod.findUnique).not.toHaveBeenCalled();
  });

  it('lists non-archived periods with default pagination for a viewer', async () => {
    const response = await get('', 'viewer').expect(200);
    expect(response.body.meta.pagination).toEqual({
      type: 'offset',
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    expect(response.body.data[0]).toMatchObject({
      id: 12,
      cycleType: 'biannual',
      permissions: { canArchive: false },
    });
    const args = prisma.reportPeriod.findMany.mock.calls[0]?.[0];
    expect(args).toMatchObject({
      orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 20,
    });
    expect(args.where.archivedAt).toBeNull();
  });

  it('filters archived periods', async () => {
    await get('?status=archived', 'admin').expect(200);
    const args = prisma.reportPeriod.findMany.mock.calls[0]?.[0];
    expect(args.where.archivedAt).toEqual({ not: null });
  });

  it('filters open periods in SQL', async () => {
    await get('?status=open', 'admin').expect(200);
    const args = prisma.reportPeriod.findMany.mock.calls[0]?.[0];
    expect(args.where.startDate).toEqual({ lte: reportCalendarDate(now) });
    expect(args.where.submissionDeadline).toEqual({ gte: now });
  });

  it('applies search, cycleType, year and paging filters', async () => {
    await get(
      '?search=%20Q1%20&cycleType=biannual&year=2026&page=2&limit=5',
      'admin',
    ).expect(200);
    const args = prisma.reportPeriod.findMany.mock.calls[0]?.[0];
    expect(args.skip).toBe(5);
    expect(args.take).toBe(5);
    expect(args.where.name).toEqual({ contains: 'Q1', mode: 'insensitive' });
    expect(args.where.cycleType).toEqual({ code: 'semi_annual' });
    expect(args.where.AND).toEqual([
      {
        startDate: {
          gte: new Date('2026-01-01T00:00:00.000Z'),
          lt: new Date('2027-01-01T00:00:00.000Z'),
        },
      },
    ]);
  });

  it('ignores a blank search', async () => {
    await get('?search=%20%20', 'admin').expect(200);
    const args = prisma.reportPeriod.findMany.mock.calls[0]?.[0];
    expect(args.where).not.toHaveProperty('name');
  });

  it('rejects limit above 100', async () => {
    await get('?limit=101', 'viewer')
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
      });
    expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
  });

  it('shows admin permissions in the list', async () => {
    const response = await get('', 'admin').expect(200);
    expect(response.body.data[0].permissions.canEditSchedule).toBe(true);
  });

  it('returns 404 for an unknown or malformed period id', async () => {
    prisma.reportPeriod.findUnique.mockResolvedValue(null);
    await get('/999', 'viewer')
      .expect(404)
      .expect(({ body }) => {
        expect(body).toMatchObject({ error: { code: 'NOT_FOUND' } });
      });
    await get('/abc', 'viewer').expect(404);
  });

  it('returns one period by id', async () => {
    const response = await get('/12', 'viewer').expect(200);
    expect(response.body.data).toMatchObject({ id: 12, reportCount: 0 });
    expect(prisma.reportPeriod.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 12 } }),
    );
  });

  it('returns the six stats counters respecting cycleType and year', async () => {
    prisma.reportPeriod.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(6);
    const response = await get(
      '/stats?year=2026&cycleType=monthly',
      'viewer',
    ).expect(200);
    expect(Object.keys(response.body.data).sort()).toEqual(
      [
        'archived',
        'closed',
        'closedThisYear',
        'configurationRequired',
        'open',
        'upcoming',
      ].sort(),
    );
    expect(prisma.reportPeriod.count).toHaveBeenCalledTimes(6);
    for (const [args] of prisma.reportPeriod.count.mock.calls) {
      expect(args.where.cycleType).toEqual({ code: 'monthly' });
    }
  });

  it('rejects status on the stats endpoint', async () => {
    await get('/stats?status=open', 'viewer').expect(400);
  });
});
