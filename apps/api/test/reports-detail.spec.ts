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

const signingSecret = 'reports-detail-test-signing-key';
const createdAt = new Date('2026-01-02T03:04:05.000Z');
const completedAt = new Date('2026-01-03T03:04:05.000Z');
const submittedAt = new Date('2026-01-04T03:04:05.000Z');
const reviewedAt = new Date('2026-01-05T03:04:05.000Z');

const stepKeys = [
  'general_production',
  'environment_eco_industrial',
  'wastewater_reuse',
  'solid_waste',
  'byproduct_exchange',
  'emissions',
] as const;
const untouchedSteps = stepKeys.map((stepKey) => ({
  stepKey,
  status: 'draft',
  draftData: null,
  completedAt: null,
  completedById: null,
}));
const completedSteps = untouchedSteps.map((step) => ({
  ...step,
  status: 'completed',
  completedAt,
  completedById: 7,
}));
const report = {
  id: 303,
  businessId: 101,
  periodId: 202,
  status: 'draft',
  version: 4,
  createdAt,
  updatedAt: createdAt,
  submittedAt: null,
  reviewedAt: null,
  businessSnapshot: null,
  periodSnapshot: null,
  reporterName: 'Nguyễn Văn A',
  reporterTitle: null,
  reporterPhone: '0900000000',
  business: {
    name: 'Công ty A',
    taxCode: '0401234567',
    address: '12 Đường số 3',
    zone: { name: 'KCN Hòa Khánh' },
  },
  productionInfo: null,
  resourceCost: {
    waterSource: 'Nước máy KCN',
    cleanWaterM3: new Prisma.Decimal('1250.5'),
    electricityKwh: null,
    renewableEnergyKw: null,
    boilerCapacityTonPerHour: null,
    energyCostElectricityVnd: null,
    energyCostFuelVnd: null,
    recyclingRevenueVnd: null,
    environmentalDamageCost: null,
  },
  environmentalCompliance: {
    hasEia: true,
    hasEnvPermit: false,
    hasIso14001: false,
    hasCpRecp: true,
    hasPeriodicMonitoring: true,
    monitoringIntervalMonths: 5,
    monitoringParameters: 'pH, COD',
    monitoringConnectedToZone: false,
  },
  ecoReadiness: null,
  wastewater: {
    flowRate: new Prisma.Decimal('120'),
    wwtpCapacity: null,
    operatingCost: null,
    connectionStatus: 'no_connection',
    hasReuseDemand: false,
  },
  wastewaterStageAllocations: [
    { stageName: 'Sản xuất', percentage: new Prisma.Decimal('100') },
  ],
  wastewaterTreatmentSystems: [],
  wastewaterParameters: [],
  wastewaterReuse: null,
  solidWaste: null,
  solidWasteDetails: [
    {
      wasteGroup: 'organic',
      wasteType: 'Thức ăn thừa',
      quantityKgPerMonth: new Prisma.Decimal('120'),
      treatmentMethod: null,
    },
  ],
  hazardousWasteRecyclables: [],
  wasteStorageEquipment: [],
  wasteCollections: [],
  byproductExchanges: [
    {
      partnerBusinessName: 'Công ty Giấy Hòa Khánh',
      partnerProductionType: null,
      quantity: new Prisma.Decimal('12.5'),
      frequency: 'monthly',
      exchangeType: { value: 'Mua bán' },
    },
  ],
  secondaryMaterialNeeds: [],
  airEmissions: null,
  airEmissionParameters: [
    { parameterName: 'Bụi tổng', value: new Prisma.Decimal('85.2') },
  ],
  fuelUsage: [
    { fuelName: 'lpg', quantity: new Prisma.Decimal('450'), unit: 'kg/tháng' },
  ],
  stepProgress: untouchedSteps,
};
const untouchedProgress = {
  status: 'draft',
  completedAt: null,
  completedById: null,
};

const prisma = {
  user: { findFirst: vi.fn() },
  report: { findFirst: vi.fn() },
};
const sessions = { verify: vi.fn() };

class DetailTestInfrastructure {}
const testInfrastructure: DynamicModule = {
  module: DetailTestInfrastructure,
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

class DetailTestModule {}
const testModule: DynamicModule = {
  module: DetailTestModule,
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

describe('GET /api/reports/:reportId', () => {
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
    prisma.user.findFirst.mockResolvedValue({ business: { id: 101 } });
    givenReport();
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
  });

  function givenReport(overrides: object = {}) {
    const stored = { ...report, ...overrides };
    prisma.report.findFirst.mockImplementation(
      ({ where }: Prisma.ReportFindFirstArgs) =>
        where?.id === stored.id &&
        (where.businessId === undefined ||
          where.businessId === stored.businessId)
          ? stored
          : null,
    );
  }

  function read(role?: string, path = '303') {
    const call = request(app.getHttpServer()).get(`/api/reports/${path}`);
    if (!role) return call;
    sessions.verify.mockResolvedValue({
      id: 42,
      role,
      status: 'active',
      // Deliberately different: ownership must come from the database.
      businessId: 999,
    });
    return call.set('Authorization', `Bearer ${token}`);
  }

  describe('access', () => {
    it('requires authentication', async () => {
      await read().expect(401);
      expect(prisma.report.findFirst).not.toHaveBeenCalled();
    });

    it('forbids a role outside the report readers', async () => {
      await read('unknown').expect(403);
      expect(prisma.report.findFirst).not.toHaveBeenCalled();
    });

    // Exact filters: no period, deadline, cycle or status restriction on reads.
    it.each(['admin', 'data_entry', 'officer', 'viewer'])(
      'lets %s read any non-deleted business in any period',
      async (role) => {
        await read(role).expect(200);
        expect(prisma.user.findFirst).not.toHaveBeenCalled();
        expect(prisma.report.findFirst).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            where: { id: 303, business: { is: { deletedAt: null } } },
          }),
        );
      },
    );

    it('lets a business read its own report in any period, including closed ones', async () => {
      await read('business').expect(200);
      expect(prisma.report.findFirst).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          where: {
            id: 303,
            businessId: 101,
            business: { is: { deletedAt: null } },
          },
        }),
      );
    });

    it('hides a report of another business behind the missing-report response', async () => {
      givenReport({ businessId: 555 });
      const foreign = await read('business').expect(404);
      const missing = await read('business', '404').expect(404);
      expect(foreign.body).toEqual({
        error: { code: 'NOT_FOUND', message: 'Không tìm thấy báo cáo.' },
      });
      expect(foreign.body).toEqual(missing.body);
    });

    it('rejects a business account without an active business', async () => {
      prisma.user.findFirst.mockResolvedValue(null);
      const response = await read('business').expect(404);
      expect(response.body).toEqual({
        error: { code: 'NOT_FOUND', message: 'Không tìm thấy báo cáo.' },
      });
      expect(prisma.report.findFirst).not.toHaveBeenCalled();
    });

    it('returns 404 to staff for a missing report', async () => {
      const response = await read('officer', '404').expect(404);
      expect(response.body).toEqual({
        error: { code: 'NOT_FOUND', message: 'Không tìm thấy báo cáo.' },
      });
    });
  });

  describe('report ID', () => {
    it.each(['0', '-1', '1.5', '1e2', '0x10', 'abc', '2147483648'])(
      'rejects %s before querying the database',
      async (id) => {
        const response = await read('officer', id).expect(400);
        expect(response.body).toMatchObject({
          error: {
            code: 'VALIDATION_ERROR',
            details: { issues: [{ path: 'reportId' }] },
          },
        });
        expect(prisma.report.findFirst).not.toHaveBeenCalled();
      },
    );

    it('accepts the largest database ID', async () => {
      givenReport({ id: 2_147_483_647 });
      await read('officer', '2147483647').expect(200);
    });
  });

  describe('response', () => {
    it('returns a new draft without reporting untouched steps as discarded', async () => {
      const response = await read('officer').expect(200);
      expect(response.body).toEqual({
        data: {
          id: 303,
          businessId: 101,
          periodId: 202,
          status: 'draft',
          version: 4,
          currentStep: 'general-production',
          completedSteps: [],
          progress: {
            'general-production': untouchedProgress,
            'environment-eco-industrial': untouchedProgress,
            'wastewater-reuse': untouchedProgress,
            'solid-waste': untouchedProgress,
            'byproduct-exchange': untouchedProgress,
            emissions: untouchedProgress,
          },
          businessSnapshot: null,
          periodSnapshot: null,
          sections: {
            'general-production': null,
            'environment-eco-industrial': null,
            'wastewater-reuse': null,
            'solid-waste': null,
            'byproduct-exchange': null,
            emissions: null,
          },
          createdAt: createdAt.toISOString(),
          updatedAt: createdAt.toISOString(),
          submittedAt: null,
          reviewedAt: null,
        },
      });
    });

    it('returns immutable business and period snapshots when they exist', async () => {
      givenReport({
        businessSnapshot: {
          name: 'Công ty A tại thời điểm nộp',
          taxCode: '0401234567',
          address: '12 Đường số 3',
        },
        periodSnapshot: {
          name: 'Báo cáo năm 2026',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      });

      const { body } = await read('officer').expect(200);

      expect(body.data.businessSnapshot).toEqual({
        name: 'Công ty A tại thời điểm nộp',
        taxCode: '0401234567',
        address: '12 Đường số 3',
      });
      expect(body.data.periodSnapshot).toEqual({
        name: 'Báo cáo năm 2026',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
      });
    });

    it('returns saved drafts unchanged, including empty and partial ones', async () => {
      const partial = { materials: '', rows: [{ amount: null }] };
      givenReport({
        stepProgress: untouchedSteps.map((step, index) => ({
          ...step,
          draftData: index === 0 ? partial : index === 1 ? {} : null,
        })),
      });
      const { body } = await read('business').expect(200);
      expect(body.data.sections['general-production']).toEqual(partial);
      expect(body.data.sections['environment-eco-industrial']).toEqual({});
      expect(body.meta).toBeUndefined();
    });

    it.each([[[]], ['text'], [''], [0], [false]])(
      'discards an unreadable draft %j without failing',
      async (draftData) => {
        givenReport({
          stepProgress: untouchedSteps.map((step) =>
            step.stepKey === 'solid_waste' ? { ...step, draftData } : step,
          ),
        });
        const { body } = await read('officer').expect(200);
        expect(body.data.sections['solid-waste']).toBeNull();
        expect(body.data.progress['solid-waste'].status).toBe('draft');
        expect(body.meta).toEqual({ discardedDrafts: ['solid-waste'] });
      },
    );

    it('follows UI step order regardless of database row order', async () => {
      givenReport({
        stepProgress: untouchedSteps
          .map((step, index) =>
            index === 0 ? completedSteps[0] : { ...step, draftData: [] },
          )
          .reverse(),
      });
      const { body } = await read('officer').expect(200);
      expect(body.data.completedSteps).toEqual(['general-production']);
      expect(body.data.currentStep).toBe('environment-eco-industrial');
      expect(body.meta.discardedDrafts).toEqual([
        'environment-eco-industrial',
        'wastewater-reuse',
        'solid-waste',
        'byproduct-exchange',
        'emissions',
      ]);
    });

    it('returns completion metadata and no current step when all are completed', async () => {
      givenReport({ stepProgress: completedSteps });
      const { body } = await read('officer').expect(200);
      expect(body.data.currentStep).toBeNull();
      expect(body.data.completedSteps).toHaveLength(6);
      expect(body.data.progress.emissions).toEqual({
        status: 'completed',
        completedAt: completedAt.toISOString(),
        completedById: 7,
      });
      expect(body.meta).toBeUndefined();
    });

    it('builds the completed step 1 section from the stored tables', async () => {
      givenReport({
        stepProgress: untouchedSteps.map((step, index) =>
          index === 0 ? completedSteps[0] : step,
        ),
      });
      const { body } = await read('business').expect(200);
      expect(body.data.sections['general-production']).toMatchObject({
        businessName: 'Công ty A',
        industrialPark: 'KCN Hòa Khánh',
        contactName: 'Nguyễn Văn A',
        titleDepartment: '',
        totalEmployees: null,
        cleanWaterSource: 'Nước máy KCN',
        cleanWaterMonthly: 1250.5,
        lpgMonthly: 450,
        coalMonthly: null,
      });
      expect(body.data.sections['environment-eco-industrial']).toBeNull();
    });

    it('builds the completed step 2 section from the stored tables', async () => {
      givenReport({
        stepProgress: untouchedSteps.map((step, index) =>
          index <= 1 ? completedSteps[index] : step,
        ),
      });
      const { body } = await read('viewer').expect(200);
      expect(body.data.sections['environment-eco-industrial']).toMatchObject({
        environmentalDocument: 'da_co',
        environmentalPermit: 'chua_co',
        monitoringFrequency: 'other',
        monitoringCustomMonths: 5,
        automaticConnection: 'chua',
        eipKnowledge: null,
        supportNeeds: [],
      });
      expect(body.data.sections['wastewater-reuse']).toBeNull();
    });

    it('builds the completed step 3 section from the stored tables', async () => {
      givenReport({
        stepProgress: untouchedSteps.map((step, index) =>
          index <= 2 ? completedSteps[index] : step,
        ),
      });
      const { body } = await read('officer').expect(200);
      expect(body.data.sections['wastewater-reuse']).toMatchObject({
        wastewaterFlow: 120,
        processRows: [{ stage: 'Sản xuất', percentage: 100 }],
        dischargeMode: 'no_connection',
        reuseDemand: 'no',
        reusePurposes: [],
      });
      expect(body.data.sections['solid-waste']).toBeNull();
    });

    it('builds the completed step 4 section from the stored tables', async () => {
      givenReport({
        stepProgress: untouchedSteps.map((step, index) =>
          index <= 3 ? completedSteps[index] : step,
        ),
      });
      const { body } = await read('officer').expect(200);
      expect(body.data.sections['solid-waste']).toMatchObject({
        ordinaryWaste: null,
        ordinaryGroups: {
          organic: {
            rows: [{ category: 'Thức ăn thừa', amount: 120, handling: '' }],
          },
          recyclable: { rows: [] },
        },
        ordinaryContract: null,
      });
      expect(body.data.sections['byproduct-exchange']).toBeNull();
    });

    it('builds the completed step 5 section from the stored tables', async () => {
      givenReport({
        stepProgress: untouchedSteps.map((step, index) =>
          index <= 4 ? completedSteps[index] : step,
        ),
      });
      const { body } = await read('officer').expect(200);
      expect(body.data.sections['byproduct-exchange']).toMatchObject({
        hasExchanged: null,
        exchangePartners: [
          {
            name: 'Công ty Giấy Hòa Khánh',
            volume: 12.5,
            exchangeType: 'commercial',
          },
        ],
        barriers: [],
      });
      expect(body.data.sections.emissions).toBeNull();
    });

    it('builds every section when all six steps are completed', async () => {
      givenReport({ stepProgress: completedSteps });
      const { body } = await read('officer').expect(200);
      expect(body.data.sections.emissions).toMatchObject({
        hasEmission: null,
        pollutants: [{ parameter: 'Bụi tổng', concentration: 85.2 }],
      });
      for (const section of Object.values(body.data.sections)) {
        expect(section).not.toBeNull();
      }
    });

    it('keeps returning the saved draft of step 1 instead of the tables', async () => {
      const draft = { contactName: 'Bản nháp' };
      givenReport({
        stepProgress: untouchedSteps.map((step, index) =>
          index === 0 ? { ...step, draftData: draft } : step,
        ),
      });
      const { body } = await read('officer').expect(200);
      expect(body.data.sections['general-production']).toEqual(draft);
    });

    it('loads the step 1 tables and fuel rows in insertion order', async () => {
      await read('officer').expect(200);
      expect(prisma.report.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            reporterName: true,
            business: {
              select: {
                name: true,
                taxCode: true,
                address: true,
                zone: { select: { name: true } },
              },
            },
            productionInfo: expect.any(Object),
            resourceCost: expect.any(Object),
            fuelUsage: expect.objectContaining({ orderBy: { id: 'asc' } }),
            environmentalCompliance: expect.any(Object),
            ecoReadiness: expect.any(Object),
            wastewater: expect.any(Object),
            wastewaterReuse: expect.any(Object),
            wastewaterStageAllocations: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            wastewaterTreatmentSystems: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            wastewaterParameters: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            solidWaste: expect.any(Object),
            wasteCollections: expect.any(Object),
            solidWasteDetails: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            hazardousWasteRecyclables: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            wasteStorageEquipment: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            byproductExchanges: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            secondaryMaterialNeeds: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
            airEmissions: expect.any(Object),
            airEmissionParameters: expect.objectContaining({
              orderBy: { id: 'asc' },
            }),
          }),
        }),
      );
    });

    it.each(['under_review', 'approved', 'rejected', 'overdue'])(
      'reads a %s report with its submission and review timestamps',
      async (status) => {
        givenReport({ status, submittedAt, reviewedAt });
        const { body } = await read('business').expect(200);
        expect(body.data).toMatchObject({
          status,
          submittedAt: submittedAt.toISOString(),
          reviewedAt: reviewedAt.toISOString(),
        });
      },
    );

    it('reports a broken six-row progress invariant as a server error', async () => {
      givenReport({ stepProgress: untouchedSteps.slice(1) });
      const response = await read('officer').expect(500);
      expect(response.body).toMatchObject({
        error: { code: 'INTERNAL_SERVER_ERROR' },
      });
    });
  });

  it('documents the path parameter and response', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    const operation = document.paths['/api/reports/{reportId}']?.get;
    expect(operation?.parameters).toEqual([
      expect.objectContaining({
        name: 'reportId',
        in: 'path',
        schema: expect.objectContaining({
          type: 'integer',
          minimum: 1,
          maximum: 2_147_483_647,
        }),
      }),
    ]);
    expect(operation?.responses['200']).toMatchObject({
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ReportDetailResponseDto' },
        },
      },
    });
    expect(operation?.responses['404']).toMatchObject({
      description: 'Không tìm thấy báo cáo.',
    });
    expect(document.components?.schemas?.['ReportDetailDataDto']).toMatchObject(
      {
        properties: {
          progress: { required: expect.arrayContaining(['emissions']) },
          sections: { required: expect.arrayContaining(['emissions']) },
          reviewedAt: { nullable: true },
        },
      },
    );
  });
});
