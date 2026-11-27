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

import {
  Prisma,
  type ReportCycleCode,
} from '../src/generated/prisma/client.js';
import { AuditLogService } from '../src/infrastructure/audit/audit-log.service.js';
import { LoggerModule } from '../src/infrastructure/logger/logger.module.js';
import { EmailDeliveryService } from '../src/infrastructure/mail/email-delivery.service.js';
import { MailTemplateService } from '../src/infrastructure/mail/mail-template.service.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { ReportPeriodsModule } from '../src/modules/report-periods/index.js';
import { ReportPeriodsMapper } from '../src/modules/report-periods/report-periods.mapper.js';
import {
  type ReportPeriodRecord,
  statusWhere,
} from '../src/modules/report-periods/report-periods.repository.js';
import { SESSION_VERIFIER } from '../src/shared/auth/session-verifier.js';
import {
  endOfVnDay,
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
  $transaction: vi.fn(),
  user: { findFirst: vi.fn() },
  reportCycleType: { findUnique: vi.fn(), findMany: vi.fn() },
  reportPeriod: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    // Archive re-reads the row it just updated with findUniqueOrThrow.
    findUniqueOrThrow: vi.fn((args: unknown) =>
      prisma.reportPeriod.findUnique(args),
    ),
    count: vi.fn(),
    create: vi.fn(),
    createManyAndReturn: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
  },
};
const audit = {
  recordInTransaction: vi.fn(),
  recordManyInTransaction: vi.fn(),
};
const sessions = { verify: vi.fn() };

class TestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: TestInfrastructure,
  global: true,
  providers: [
    { provide: PrismaService, useValue: prisma },
    { provide: SESSION_VERIFIER, useValue: sessions },
    { provide: AuditLogService, useValue: audit },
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

  it.each(['', '/stats', '/12', '/cycle-types'])(
    'forbids business on GET %s',
    async (path) => {
      await get(path, 'business').expect(403);
      expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
      expect(prisma.reportPeriod.count).not.toHaveBeenCalled();
      expect(prisma.reportPeriod.findUnique).not.toHaveBeenCalled();
    },
  );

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

  it.each(['admin', 'officer', 'data_entry', 'viewer'])(
    'lists cycle types for %s with public codes, ordered by month count then id',
    async (role) => {
      prisma.reportCycleType.findMany.mockResolvedValue([
        { id: 1, code: 'monthly', name: 'Hàng tháng', monthCount: 1 },
        { id: 4, code: 'semi_annual', name: '6 tháng/lần', monthCount: 6 },
        { id: 7, code: 'supplementary', name: 'Bổ sung', monthCount: null },
      ]);

      const response = await get('/cycle-types', role).expect(200);

      expect(response.body.data).toEqual([
        { id: 1, code: 'monthly', name: 'Hàng tháng', monthCount: 1 },
        { id: 4, code: 'biannual', name: '6 tháng/lần', monthCount: 6 },
        { id: 7, code: 'supplementary', name: 'Bổ sung', monthCount: null },
      ]);
      expect(prisma.reportCycleType.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [
            { monthCount: { sort: 'asc', nulls: 'last' } },
            { id: 'asc' },
          ],
        }),
      );
      expect(prisma.reportPeriod.findUnique).not.toHaveBeenCalled();
    },
  );

  it('rejects status on the stats endpoint', async () => {
    await get('/stats?status=open', 'viewer').expect(400);
  });
});

describe('report-periods create and update endpoints', () => {
  let app: INestApplication<App>;
  let token: string;

  const deadlineOf = (isoDate: string) =>
    new Date(`${isoDate}T23:59:59.999+07:00`);
  const quarterlyType = { id: 3, code: 'quarterly' };
  const supplementaryType = { id: 7, code: 'supplementary' };

  type Candidate = {
    id: number;
    name: string;
    cycleTypeId: number;
    startDate: Date;
    endDate: Date;
    archivedAt: Date | null;
  };
  const candidate = (overrides: Partial<Candidate>): Candidate => ({
    id: 12,
    name: 'Năm 2026 - Quý 1',
    cycleTypeId: quarterlyType.id,
    startDate: new Date('2026-01-01'),
    endDate: new Date('2026-03-31'),
    archivedAt: null,
    ...overrides,
  });

  const stored = (overrides: Record<string, unknown> = {}) => ({
    ...record,
    id: 20,
    cycleTypeId: quarterlyType.id,
    cycleType: { code: 'quarterly' },
    ...overrides,
  });

  const serializationFailure = () =>
    new Prisma.PrismaClientKnownRequestError('Serialization failure', {
      code: 'P2034',
      clientVersion: 'test',
    });
  const startDateViolation = () =>
    new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
      meta: {
        modelName: 'ReportPeriod',
        driverAdapterError: {
          cause: {
            constraint: { fields: ['cycle_type_id', 'start_date'] },
            kind: 'UniqueConstraintViolation',
          },
        },
      },
    });

  const validCreate = {
    name: 'Năm 2026 - Quý 2',
    cycleType: 'quarterly',
    startDate: '2026-04-01',
    endDate: '2026-06-30',
  };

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
    prisma.$transaction.mockImplementation(
      (run: (tx: typeof prisma) => unknown) => run(prisma),
    );
    prisma.reportCycleType.findUnique.mockImplementation(
      ({ where }: { where: { code: string } }) =>
        Promise.resolve(
          where.code === 'supplementary' ? supplementaryType : quarterlyType,
        ),
    );
    prisma.reportPeriod.findMany.mockResolvedValue([]);
    prisma.reportPeriod.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve(stored({ ...data, id: 30 })),
    );
    prisma.reportPeriod.update.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve(stored(data)),
    );
    audit.recordInTransaction.mockResolvedValue(undefined);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
  });

  function send(
    method: 'post' | 'patch' | 'delete',
    path: string,
    body: object,
    role = 'admin',
  ) {
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      businessId: null,
    });
    return request(app.getHttpServer())
      [method](`/api/report-periods${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  describe('POST /api/report-periods', () => {
    it('forbids non-admin roles', async () => {
      await send('post', '', validCreate, 'officer').expect(403);
      expect(prisma.reportPeriod.create).not.toHaveBeenCalled();
    });

    it('defaults the deadline to the end of endDate in Vietnam time', async () => {
      const response = await send('post', '', validCreate).expect(201);
      const args = prisma.reportPeriod.create.mock.calls[0]?.[0];
      expect(args.data).toMatchObject({
        name: 'Năm 2026 - Quý 2',
        cycleTypeId: quarterlyType.id,
        startDate: new Date('2026-04-01T00:00:00.000Z'),
        endDate: new Date('2026-06-30T00:00:00.000Z'),
        submissionDeadline: deadlineOf('2026-06-30'),
      });
      expect(response.body.data).toMatchObject({
        id: 30,
        cycleType: 'quarterly',
        submissionDeadline: '2026-06-30T16:59:59.999Z',
      });
      expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: 'Serializable',
      });
    });

    it('rejects a deadline before endDate on the submissionDeadlineDate path', async () => {
      const response = await send('post', '', {
        ...validCreate,
        submissionDeadlineDate: '2026-06-29',
      }).expect(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details.issues).toContainEqual(
        expect.objectContaining({ path: 'submissionDeadlineDate' }),
      );
      expect(prisma.reportPeriod.create).not.toHaveBeenCalled();
    });

    it('rejects an overlapping range of the same recurring cycle', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 12,
          name: 'Năm 2026 - Quý 2 cũ',
          startDate: new Date('2026-03-01'),
          endDate: new Date('2026-05-31'),
        }),
      ]);
      const response = await send('post', '', validCreate).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      expect(response.body.error.details.conflicts).toEqual([
        { id: 12, name: 'Năm 2026 - Quý 2 cũ', reason: 'date_range' },
      ]);
      expect(prisma.reportPeriod.create).not.toHaveBeenCalled();
      expect(audit.recordInTransaction).not.toHaveBeenCalled();
    });

    it('rejects the start date of an archived period of the same cycle', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 15,
          name: 'Kỳ đã lưu trữ',
          startDate: new Date('2026-04-01'),
          endDate: new Date('2026-06-30'),
          archivedAt: new Date('2026-05-01T00:00:00.000Z'),
        }),
      ]);
      const response = await send('post', '', validCreate).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      expect(response.body.error.details.conflicts[0]).toEqual({
        id: 15,
        name: 'Kỳ đã lưu trữ',
        reason: 'start_date',
      });
      const where = prisma.reportPeriod.findMany.mock.calls[0]?.[0].where;
      expect(where.OR).toContainEqual({
        cycleTypeId: quarterlyType.id,
        startDate: new Date('2026-04-01T00:00:00.000Z'),
      });
    });

    it('ignores archived periods for the range and name rules', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 16,
          name: 'Năm 2026 - Quý 2',
          startDate: new Date('2026-03-01'),
          endDate: new Date('2026-05-31'),
          archivedAt: new Date('2026-05-01T00:00:00.000Z'),
        }),
      ]);
      await send('post', '', validCreate).expect(201);
    });

    it('lets a supplementary period overlap recurring and supplementary periods', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 12,
          name: 'Năm 2026 - Quý 2 khác',
          startDate: new Date('2026-04-01'),
          endDate: new Date('2026-06-30'),
        }),
        candidate({
          id: 13,
          name: 'Đợt bổ sung 1',
          cycleTypeId: supplementaryType.id,
          startDate: new Date('2026-04-10'),
          endDate: new Date('2026-05-10'),
        }),
      ]);
      await send('post', '', {
        name: 'Đợt bổ sung 2',
        cycleType: 'supplementary',
        startDate: '2026-04-15',
        endDate: '2026-05-15',
      }).expect(201);
      const where = prisma.reportPeriod.findMany.mock.calls[0]?.[0].where;
      expect(where.OR).toHaveLength(2);
    });

    it('rejects a duplicate name ignoring case and surrounding spaces', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 12,
          name: 'Năm 2026 - Quý 1',
          cycleTypeId: 99,
        }),
      ]);
      const response = await send('post', '', {
        ...validCreate,
        name: ' năm 2026 - quý 1 ',
      }).expect(409);
      expect(response.body.error.details.conflicts).toEqual([
        { id: 12, name: 'Năm 2026 - Quý 1', reason: 'name' },
      ]);
      const where = prisma.reportPeriod.findMany.mock.calls[0]?.[0].where;
      expect(where.OR).toContainEqual({
        archivedAt: null,
        name: { equals: 'năm 2026 - quý 1', mode: 'insensitive' },
      });
    });

    it('reports one entry per period with start_date taking precedence', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 12,
          name: 'Năm 2026 - Quý 2',
          startDate: new Date('2026-04-01'),
          endDate: new Date('2026-06-30'),
        }),
      ]);
      const response = await send('post', '', validCreate).expect(409);
      expect(response.body.error.details.conflicts).toEqual([
        { id: 12, name: 'Năm 2026 - Quý 2', reason: 'start_date' },
      ]);
    });

    it('maps the cycle and start date unique violation to PERIOD_OVERLAP', async () => {
      prisma.reportPeriod.create.mockRejectedValue(startDateViolation());
      const response = await send('post', '', validCreate).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
    });

    it('rethrows other unique violations', async () => {
      prisma.reportPeriod.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['other_column'] },
        }),
      );
      const response = await send('post', '', validCreate).expect(409);
      expect(response.body.error.code).toBe('CONFLICT');
    });

    it('retries once on a serialization failure, then returns PERIOD_OVERLAP', async () => {
      prisma.$transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Serialization failure', {
          code: 'P2034',
          clientVersion: 'test',
        }),
      );
      const response = await send('post', '', validCreate).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    });

    it('writes a report_period.created audit row in the transaction', async () => {
      await send('post', '', {
        ...validCreate,
        submissionDeadlineDate: '2026-07-15',
      }).expect(201);
      expect(audit.recordInTransaction).toHaveBeenCalledWith(prisma, {
        actorId: 42,
        action: 'report_period.created',
        entityType: 'report_period',
        entityId: 30,
        metadata: {
          name: 'Năm 2026 - Quý 2',
          cycleType: 'quarterly',
          startDate: '2026-04-01',
          endDate: '2026-06-30',
          submissionDeadline: '2026-07-15T16:59:59.999Z',
        },
      });
    });
  });

  describe('PATCH /api/report-periods/:periodId', () => {
    const q1 = () =>
      stored({
        id: 20,
        name: 'Năm 2026 - Quý 1',
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-03-31'),
        submissionDeadline: deadlineOf('2026-03-31'),
        _count: { reports: 0 },
      });

    it('forbids non-admin roles', async () => {
      await send('patch', '/20', { name: 'Kỳ mới' }, 'data_entry').expect(403);
    });

    it('rejects an empty patch', async () => {
      const response = await send('patch', '/20', {}).expect(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects date changes on a period with reports', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue({
        ...q1(),
        _count: { reports: 2 },
      });
      const response = await send('patch', '/20', {
        startDate: '2026-01-02',
      }).expect(409);
      expect(response.body.error.code).toBe('PERIOD_IN_USE');
      expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
    });

    it('rejects edits to an archived period', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue({
        ...q1(),
        archivedAt: new Date('2026-05-01T00:00:00.000Z'),
      });
      const response = await send('patch', '/20', { name: 'Kỳ mới' }).expect(
        409,
      );
      expect(response.body.error.code).toBe('PERIOD_ARCHIVED');
      expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
    });

    it('returns 404 for an unknown period', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue(null);
      await send('patch', '/999', { name: 'Kỳ mới' }).expect(404);
    });

    it('moves a default deadline with a new endDate and audits changed keys', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue(q1());
      const response = await send('patch', '/20', {
        endDate: '2026-04-30',
      }).expect(200);
      const args = prisma.reportPeriod.update.mock.calls[0]?.[0];
      expect(args.where).toEqual({ id: 20 });
      expect(args.data).toEqual({
        endDate: new Date('2026-04-30T00:00:00.000Z'),
        submissionDeadline: deadlineOf('2026-04-30'),
      });
      expect(response.body.data).toMatchObject({
        endDate: '2026-04-30',
        submissionDeadline: '2026-04-30T16:59:59.999Z',
      });
      expect(audit.recordInTransaction).toHaveBeenCalledWith(prisma, {
        actorId: 42,
        action: 'report_period.updated',
        entityType: 'report_period',
        entityId: 20,
        metadata: {
          before: {
            endDate: '2026-03-31',
            submissionDeadline: '2026-03-31T16:59:59.999Z',
          },
          after: {
            endDate: '2026-04-30',
            submissionDeadline: '2026-04-30T16:59:59.999Z',
          },
        },
      });
      const where = prisma.reportPeriod.findMany.mock.calls[0]?.[0].where;
      expect(where.id).toEqual({ not: 20 });
    });

    it('keeps a custom deadline and rejects it when it falls before the new endDate', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue({
        ...q1(),
        submissionDeadline: deadlineOf('2026-04-15'),
      });
      const response = await send('patch', '/20', {
        endDate: '2026-04-30',
      }).expect(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details.issues).toContainEqual(
        expect.objectContaining({ path: 'submissionDeadlineDate' }),
      );
      expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
      expect(audit.recordInTransaction).not.toHaveBeenCalled();
    });

    it('rejects a renamed period that clashes with another name', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue(q1());
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({ id: 21, name: 'Năm 2026 - Quý 2', cycleTypeId: 99 }),
      ]);
      const response = await send('patch', '/20', {
        name: 'NĂM 2026 - QUÝ 2',
      }).expect(409);
      expect(response.body.error.details.conflicts).toEqual([
        { id: 21, name: 'Năm 2026 - Quý 2', reason: 'name' },
      ]);
    });

    it('changes only the deadline on a period with reports', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue({
        ...q1(),
        _count: { reports: 2 },
      });
      await send('patch', '/20', {
        submissionDeadlineDate: '2026-04-10',
      }).expect(200);
      expect(prisma.reportPeriod.update.mock.calls[0]?.[0].data).toEqual({
        submissionDeadline: deadlineOf('2026-04-10'),
      });
      expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
    });

    it('returns the stored period without writing when nothing changes', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue(q1());
      const response = await send('patch', '/20', {
        name: ' Năm 2026 - Quý 1 ',
        endDate: '2026-03-31',
        submissionDeadlineDate: '2026-03-31',
      }).expect(200);
      expect(response.body.data).toMatchObject({
        id: 20,
        name: 'Năm 2026 - Quý 1',
        endDate: '2026-03-31',
      });
      expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
      expect(prisma.reportPeriod.findMany).not.toHaveBeenCalled();
      expect(audit.recordInTransaction).not.toHaveBeenCalled();
    });

    it('retries an update once after a serialization failure', async () => {
      prisma.reportPeriod.findUnique.mockResolvedValue(q1());
      prisma.$transaction
        .mockRejectedValueOnce(serializationFailure())
        .mockImplementationOnce((run: (tx: typeof prisma) => unknown) =>
          run(prisma),
        );
      const response = await send('patch', '/20', { name: 'Kỳ mới' }).expect(
        200,
      );
      expect(response.body.data.name).toBe('Kỳ mới');
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
      expect(prisma.reportPeriod.update).toHaveBeenCalledTimes(1);
      expect(audit.recordInTransaction).toHaveBeenCalledTimes(1);
    });
  });

  describe('POST /api/report-periods/generate', () => {
    const cycleIds: Record<ReportCycleCode, number> = {
      monthly: 1,
      bimonthly: 2,
      quarterly: 3,
      every_4_months: 4,
      semi_annual: 5,
      annual: 6,
      supplementary: 7,
    };
    const codeById = new Map(
      Object.entries(cycleIds).map(([code, id]) => [id, code]),
    );
    const allCycles = [
      'monthly',
      'bimonthly',
      'quarterly',
      'every_4_months',
      'biannual',
      'annual',
    ];
    // Starts mid-quarter: an identical start date would be `start_date`,
    // which takes precedence over `date_range`.
    const existingQ2 = candidate({
      id: 55,
      name: 'Năm 2027 - Quý 2',
      startDate: new Date('2027-04-15'),
      endDate: new Date('2027-06-30'),
    });

    beforeEach(() => {
      prisma.reportCycleType.findMany.mockImplementation(
        ({ where }: { where: { code: { in: ReportCycleCode[] } } }) =>
          Promise.resolve(
            where.code.in.map((code) => ({ id: cycleIds[code], code })),
          ),
      );
      prisma.reportPeriod.createManyAndReturn.mockImplementation(
        ({ data }: { data: Array<Record<string, unknown>> }) =>
          Promise.resolve(
            data.map((row, index) => ({
              ...record,
              ...row,
              id: 100 + index,
              cycleType: { code: codeById.get(row.cycleTypeId as number) },
              archivedAt: null,
              archivedById: null,
              archivedBy: null,
            })),
          ),
      );
      audit.recordManyInTransaction.mockResolvedValue(undefined);
    });

    function generate(body: object, role = 'admin') {
      return send('post', '/generate', body, role);
    }

    it('forbids non-admin roles', async () => {
      await generate(
        { year: 2027, cycleTypes: ['quarterly'] },
        'officer',
      ).expect(403);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects supplementary and duplicate cycle types', async () => {
      await generate({ year: 2027, cycleTypes: ['supplementary'] }).expect(400);
      await generate({
        year: 2027,
        cycleTypes: ['quarterly', 'quarterly'],
      }).expect(400);
    });

    it('previews a dry run without writing', async () => {
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
        dryRun: true,
      }).expect(200);
      expect(response.body.data.created).toEqual([]);
      expect(response.body.data.planned).toHaveLength(4);
      expect(response.body.data.planned[0]).toEqual({
        name: 'Năm 2027 - Quý 1',
        cycleType: 'quarterly',
        startDate: '2027-01-01',
        endDate: '2027-03-31',
        submissionDeadline: '2027-03-31T16:59:59.999Z',
        outcome: 'create',
        skipReason: null,
        conflictWithId: null,
      });
      for (const planned of response.body.data.planned) {
        expect(planned).toMatchObject({ outcome: 'create', skipReason: null });
      }
      expect(prisma.reportPeriod.createManyAndReturn).not.toHaveBeenCalled();
      expect(audit.recordManyInTransaction).not.toHaveBeenCalled();
    });

    it('skips an existing overlapping period and creates the rest', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([existingQ2]);
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
        skipExisting: true,
      }).expect(201);
      expect(
        response.body.data.created.map(
          (period: { name: string }) => period.name,
        ),
      ).toEqual(['Năm 2027 - Quý 1', 'Năm 2027 - Quý 3', 'Năm 2027 - Quý 4']);
      expect(response.body.data.planned[1]).toMatchObject({
        name: 'Năm 2027 - Quý 2',
        outcome: 'skip_existing',
        skipReason: 'date_range',
        conflictWithId: 55,
      });
      expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
        isolationLevel: 'Serializable',
      });
      expect(prisma.reportPeriod.findMany).toHaveBeenCalledTimes(1);
    });

    it('skips an archived period with the same start date', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 56,
          name: 'Kỳ cũ đã lưu trữ',
          startDate: new Date('2027-01-01'),
          endDate: new Date('2027-03-31'),
          archivedAt: new Date('2026-12-01T00:00:00.000Z'),
        }),
      ]);
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
      }).expect(201);
      expect(response.body.data.created).toHaveLength(3);
      expect(response.body.data.planned[0]).toMatchObject({
        name: 'Năm 2027 - Quý 1',
        outcome: 'skip_existing',
        skipReason: 'start_date',
        conflictWithId: 56,
      });
    });

    it('fails the whole request on a conflict when skipExisting is false', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([existingQ2]);
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
        skipExisting: false,
      }).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      expect(response.body.error.details.conflicts).toEqual([
        { id: 55, name: 'Năm 2027 - Quý 2', reason: 'date_range' },
      ]);
      expect(prisma.reportPeriod.createManyAndReturn).not.toHaveBeenCalled();
      expect(audit.recordManyInTransaction).not.toHaveBeenCalled();
    });

    it('returns 200 with nothing created when every period is skipped', async () => {
      prisma.reportPeriod.findMany.mockResolvedValue([
        candidate({
          id: 57,
          name: 'Năm 2027 - Cả năm',
          cycleTypeId: cycleIds.annual,
          startDate: new Date('2027-01-01'),
          endDate: new Date('2027-12-31'),
        }),
      ]);
      const response = await generate({
        year: 2027,
        cycleTypes: ['annual'],
      }).expect(200);
      expect(response.body.data.created).toEqual([]);
      expect(response.body.data.planned).toEqual([
        expect.objectContaining({
          outcome: 'skip_existing',
          skipReason: 'start_date',
          conflictWithId: 57,
        }),
      ]);
      expect(prisma.reportPeriod.createManyAndReturn).not.toHaveBeenCalled();
      expect(audit.recordManyInTransaction).not.toHaveBeenCalled();
    });

    it('creates all six cycles in one batch with one audit batch', async () => {
      const response = await generate({
        year: 2028,
        cycleTypes: allCycles,
      }).expect(201);
      expect(response.body.data.created).toHaveLength(28);
      expect(prisma.reportPeriod.createManyAndReturn).toHaveBeenCalledTimes(1);
      const rows =
        prisma.reportPeriod.createManyAndReturn.mock.calls[0]?.[0].data;
      expect(rows).toHaveLength(28);
      for (const row of rows) {
        expect(row.submissionDeadline).toEqual(
          endOfVnDay((row.endDate as Date).toISOString().slice(0, 10)),
        );
      }
      expect(rows).toContainEqual({
        name: 'Năm 2028 - Tháng 02',
        cycleTypeId: cycleIds.monthly,
        startDate: new Date('2028-02-01T00:00:00.000Z'),
        endDate: new Date('2028-02-29T00:00:00.000Z'),
        submissionDeadline: endOfVnDay('2028-02-29'),
      });
      expect(rows).toContainEqual(
        expect.objectContaining({
          name: 'Năm 2028 - Bán niên 1',
          cycleTypeId: cycleIds.semi_annual,
        }),
      );
      expect(audit.recordManyInTransaction).toHaveBeenCalledTimes(1);
      const [tx, events] = audit.recordManyInTransaction.mock.calls[0] ?? [];
      expect(tx).toBe(prisma);
      expect(events).toHaveLength(28);
      for (const event of events) {
        expect(event).toMatchObject({
          actorId: 42,
          action: 'report_period.created',
          entityType: 'report_period',
          metadata: { source: 'generate', year: 2028 },
        });
      }
      expect(events[0]).toEqual({
        actorId: 42,
        action: 'report_period.created',
        entityType: 'report_period',
        entityId: 100,
        metadata: {
          name: 'Năm 2028 - Tháng 01',
          cycleType: 'monthly',
          startDate: '2028-01-01',
          endDate: '2028-01-31',
          submissionDeadline: '2028-01-31T16:59:59.999Z',
          source: 'generate',
          year: 2028,
        },
      });
      for (const period of response.body.data.created) {
        expect(period.submissionDeadline).toBe(
          endOfVnDay(period.endDate).toISOString(),
        );
      }
      expect(
        response.body.data.created.find(
          (period: { name: string }) => period.name === 'Năm 2028 - Bán niên 1',
        ),
      ).toMatchObject({ cycleType: 'biannual', reportCount: 0 });
    });

    it('loads conflicts once for the cycle types, year and names', async () => {
      await generate({
        year: 2027,
        cycleTypes: ['quarterly', 'annual'],
      }).expect(201);
      expect(prisma.reportPeriod.findMany).toHaveBeenCalledTimes(1);
      const where = prisma.reportPeriod.findMany.mock.calls[0]?.[0].where;
      expect(where.OR).toContainEqual({
        cycleTypeId: { in: [cycleIds.quarterly, cycleIds.annual] },
        startDate: { lte: new Date('2027-12-31T00:00:00.000Z') },
        endDate: { gte: new Date('2027-01-01T00:00:00.000Z') },
      });
      expect(where.OR).toContainEqual({
        archivedAt: null,
        OR: expect.arrayContaining([
          { name: { equals: 'Năm 2027 - Quý 1', mode: 'insensitive' } },
          { name: { equals: 'Năm 2027 - Cả năm', mode: 'insensitive' } },
        ]),
      });
    });

    it('retries once after a serialization failure and skips the new conflict', async () => {
      prisma.$transaction
        .mockRejectedValueOnce(serializationFailure())
        .mockImplementationOnce((run: (tx: typeof prisma) => unknown) =>
          run(prisma),
        );
      prisma.reportPeriod.findMany.mockResolvedValue([existingQ2]);
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
      }).expect(201);
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
      expect(response.body.data.created).toHaveLength(3);
      expect(response.body.data.planned[1]).toMatchObject({
        outcome: 'skip_existing',
        conflictWithId: 55,
      });
    });

    it('retries once after a start date unique violation', async () => {
      prisma.reportPeriod.createManyAndReturn.mockRejectedValueOnce(
        startDateViolation(),
      );
      await generate({ year: 2027, cycleTypes: ['quarterly'] }).expect(201);
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    });

    it('returns PERIOD_OVERLAP after two consecutive failures', async () => {
      prisma.$transaction.mockRejectedValue(serializationFailure());
      prisma.reportPeriod.findMany.mockResolvedValue([existingQ2]);
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
      }).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      expect(response.body.error.details.conflicts).toEqual([
        { id: 55, name: 'Năm 2027 - Quý 2', reason: 'date_range' },
      ]);
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    });

    it('does not retry when skipExisting is false', async () => {
      prisma.$transaction.mockRejectedValue(serializationFailure());
      const response = await generate({
        year: 2027,
        cycleTypes: ['quarterly'],
        skipExisting: false,
      }).expect(409);
      expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });

  describe('archive, unarchive and delete', () => {
    const adminRecord = { id: 42, fullName: 'Admin A' };
    const active = (overrides: Record<string, unknown> = {}) =>
      stored({
        name: 'Năm 2026 - Quý 1',
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-03-31'),
        submissionDeadline: deadlineOf('2026-03-31'),
        ...overrides,
      });
    const archivedAt = new Date('2026-05-01T00:00:00.000Z');
    const archived = (overrides: Record<string, unknown> = {}) =>
      active({
        archivedAt,
        archivedById: 42,
        archivedBy: adminRecord,
        ...overrides,
      });

    describe('POST /api/report-periods/:periodId/archive', () => {
      it('forbids non-admin roles', async () => {
        await send('post', '/20/archive', {}, 'officer').expect(403);
        await send('post', '/20/archive', {}, 'business').expect(403);
        expect(prisma.reportPeriod.updateMany).not.toHaveBeenCalled();
      });

      it('returns 404 for unknown and malformed ids', async () => {
        prisma.reportPeriod.updateMany.mockResolvedValue({ count: 0 });
        prisma.reportPeriod.findUnique.mockResolvedValue(null);
        await send('post', '/999/archive', {}).expect(404);
        await send('post', '/abc/archive', {}).expect(404);
      });

      it('rejects a reason above 500 characters', async () => {
        const response = await send('post', '/20/archive', {
          reason: 'x'.repeat(501),
        }).expect(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(prisma.reportPeriod.updateMany).not.toHaveBeenCalled();
      });

      it('archives the period and audits the reason', async () => {
        prisma.reportPeriod.updateMany.mockResolvedValue({ count: 1 });
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        const response = await send('post', '/20/archive', {
          reason: 'Kỳ trùng',
        }).expect(200);
        expect(response.body.data).toMatchObject({
          status: 'archived',
          archivedBy: { id: 42, fullName: 'Admin A' },
        });
        const args = prisma.reportPeriod.updateMany.mock.calls[0]?.[0];
        expect(args.where).toEqual({ id: 20, archivedAt: null });
        expect(args.data).toEqual({ archivedAt: now, archivedById: 42 });
        expect(audit.recordInTransaction).toHaveBeenCalledWith(
          prisma,
          expect.objectContaining({
            actorId: 42,
            action: 'report_period.archived',
            entityType: 'report_period',
            entityId: 20,
            metadata: { reason: 'Kỳ trùng' },
          }),
        );
      });

      it('accepts a request with no body and no content type', async () => {
        prisma.reportPeriod.updateMany.mockResolvedValue({ count: 1 });
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        sessions.verify.mockResolvedValue({
          id: 42,
          role: 'admin',
          status: 'active',
          businessId: null,
        });
        await request(app.getHttpServer())
          .post('/api/report-periods/20/archive')
          .set('Authorization', `Bearer ${token}`)
          .expect(200);
        expect(audit.recordInTransaction.mock.calls[0]?.[1].metadata).toEqual({
          reason: null,
        });
      });

      it('accepts an unarchive request with no body', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        prisma.reportPeriod.update.mockResolvedValue(active());
        sessions.verify.mockResolvedValue({
          id: 42,
          role: 'admin',
          status: 'active',
          businessId: null,
        });
        await request(app.getHttpServer())
          .post('/api/report-periods/20/unarchive')
          .set('Authorization', `Bearer ${token}`)
          .expect(200);
      });

      it('audits a null reason when omitted', async () => {
        prisma.reportPeriod.updateMany.mockResolvedValue({ count: 1 });
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        await send('post', '/20/archive', {}).expect(200);
        expect(audit.recordInTransaction.mock.calls[0]?.[1].metadata).toEqual({
          reason: null,
        });
      });

      it('rejects an already archived period', async () => {
        prisma.reportPeriod.updateMany.mockResolvedValue({ count: 0 });
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        const response = await send('post', '/20/archive', {}).expect(409);
        expect(response.body.error.code).toBe('PERIOD_ARCHIVED');
        expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
        expect(audit.recordInTransaction).not.toHaveBeenCalled();
      });
    });

    describe('POST /api/report-periods/:periodId/unarchive', () => {
      it('forbids non-admin roles', async () => {
        await send('post', '/20/unarchive', {}, 'viewer').expect(403);
      });

      it('returns 404 for an unknown period', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(null);
        await send('post', '/999/unarchive', {}).expect(404);
      });

      it('rejects a period that is not archived', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(active());
        const response = await send('post', '/20/unarchive', {}).expect(409);
        expect(response.body.error.code).toBe('PERIOD_STATUS_INVALID');
        expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
      });

      it('rejects with PERIOD_OVERLAP when an active period now covers the range', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        prisma.reportPeriod.findMany.mockResolvedValue([
          candidate({
            id: 55,
            name: 'Quý 1 thay thế',
            startDate: new Date('2026-02-01'),
            endDate: new Date('2026-04-30'),
          }),
        ]);
        const response = await send('post', '/20/unarchive', {}).expect(409);
        expect(response.body.error.code).toBe('PERIOD_OVERLAP');
        expect(response.body.error.details.conflicts).toEqual([
          { id: 55, name: 'Quý 1 thay thế', reason: 'date_range' },
        ]);
        expect(prisma.reportPeriod.update).not.toHaveBeenCalled();
        expect(audit.recordInTransaction).not.toHaveBeenCalled();
      });

      it('excludes itself from the conflict check', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        prisma.reportPeriod.update.mockResolvedValue(active());
        await send('post', '/20/unarchive', {}).expect(200);
        expect(
          prisma.reportPeriod.findMany.mock.calls[0]?.[0].where,
        ).toMatchObject({ id: { not: 20 } });
      });

      it('clears the archive fields and audits', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        prisma.reportPeriod.update.mockResolvedValue(active());
        const response = await send('post', '/20/unarchive', {}).expect(200);
        expect(response.body.data).toMatchObject({
          archivedAt: null,
          archivedBy: null,
        });
        expect(response.body.data.status).not.toBe('archived');
        const args = prisma.reportPeriod.update.mock.calls[0]?.[0];
        expect(args.data).toEqual({
          archivedAt: null,
          archivedBy: { disconnect: true },
        });
        expect(audit.recordInTransaction).toHaveBeenCalledWith(
          prisma,
          expect.objectContaining({
            action: 'report_period.unarchived',
            entityId: 20,
            metadata: {},
          }),
        );
      });

      it('maps a final serialization failure to PERIOD_OVERLAP', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(archived());
        prisma.$transaction.mockRejectedValue(serializationFailure());
        const response = await send('post', '/20/unarchive', {}).expect(409);
        expect(response.body.error.code).toBe('PERIOD_OVERLAP');
      });
    });

    describe('DELETE /api/report-periods/:periodId', () => {
      it('forbids non-admin roles', async () => {
        await send('delete', '/20', {}, 'data_entry').expect(403);
        expect(prisma.reportPeriod.delete).not.toHaveBeenCalled();
      });

      it('returns 404 for unknown and malformed ids', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(null);
        await send('delete', '/999', {}).expect(404);
        await send('delete', '/0', {}).expect(404);
      });

      it('deletes an unused period and audits the full values', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(active());
        prisma.reportPeriod.delete.mockResolvedValue(active());
        const response = await send('delete', '/20', {}).expect(204);
        expect(response.text).toBe('');
        expect(prisma.reportPeriod.delete).toHaveBeenCalledWith({
          where: { id: 20 },
        });
        expect(audit.recordInTransaction).toHaveBeenCalledWith(
          prisma,
          expect.objectContaining({
            actorId: 42,
            action: 'report_period.deleted',
            entityType: 'report_period',
            entityId: 20,
            metadata: expect.objectContaining({
              name: 'Năm 2026 - Quý 1',
              cycleType: 'quarterly',
              startDate: '2026-01-01',
              endDate: '2026-03-31',
              submissionDeadline: deadlineOf('2026-03-31').toISOString(),
            }),
          }),
        );
      });

      it('rejects a period with reports', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(
          active({ _count: { reports: 3 } }),
        );
        const response = await send('delete', '/20', {}).expect(409);
        expect(response.body.error.code).toBe('PERIOD_IN_USE');
        expect(response.body.error.details).toEqual({ reportCount: 3 });
        expect(prisma.reportPeriod.delete).not.toHaveBeenCalled();
        expect(audit.recordInTransaction).not.toHaveBeenCalled();
      });

      it('maps a concurrent foreign key violation to PERIOD_IN_USE', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(active());
        prisma.reportPeriod.delete.mockRejectedValue(
          new Prisma.PrismaClientKnownRequestError('FK failed', {
            code: 'P2003',
            clientVersion: 'test',
          }),
        );
        const response = await send('delete', '/20', {}).expect(409);
        expect(response.body.error.code).toBe('PERIOD_IN_USE');
      });

      it('does not report an audit foreign key violation as PERIOD_IN_USE', async () => {
        prisma.reportPeriod.findUnique.mockResolvedValue(active());
        prisma.reportPeriod.delete.mockResolvedValue(active());
        audit.recordInTransaction.mockRejectedValue(
          new Prisma.PrismaClientKnownRequestError('Audit FK failed', {
            code: 'P2003',
            clientVersion: 'test',
          }),
        );
        const response = await send('delete', '/20', {}).expect(409);
        expect(response.body.error.code).toBe('CONFLICT');
      });
    });
  });
});
