import { Inject, Injectable } from '@nestjs/common';

import type {
  BusinessReportHistoryQuery,
  ReportReviewQueueQuery,
} from '@ecopark-hub/api-contract';
import type {
  ReportHistoryCounts,
  ReportHistoryListItem,
  ReportHistoryQuery,
} from '@ecopark-hub/api-contract';

import { Prisma } from '@generated/prisma/client.js';
import {
  type AuditEventInput,
  AuditLogService,
} from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import {
  isSerializationConflict,
  isUniqueViolationOn,
} from '@shared/prisma/prisma-errors.js';
import { lockBusinessRow } from '@shared/report-periods/cycle-change.js';
import {
  cycleScopeWhere,
  findReportedCyclesByYear,
} from '@shared/report-periods/cycle-lock.js';
import { reportCalendarDate } from '@shared/report-periods/period-rules.js';

import type { CreateReportDraftCommand } from './dto/create-report-draft.dto.js';
import type { ReportReopenCommand } from './dto/report-reopen.dto.js';
import type { ReportReviewCommand } from './dto/report-review.dto.js';
import type { ReportStepCommand } from './dto/report-step-command.dto.js';
import type { ReportSubmitCommand } from './dto/report-submit.dto.js';
import type { ReportActor } from './reports-detail.contract.js';
import {
  EDITABLE_REPORT_STATUSES,
  REPORT_AUDIT_ACTIONS,
  REPORT_STEPS,
} from './reports.constants.js';
import { normalizeReportStep } from './steps/report-step-normalizers.js';

const businessOptionSelect = {
  id: true,
  name: true,
  taxCode: true,
} satisfies Prisma.BusinessSelect;

const selectedBusinessSelect = {
  ...businessOptionSelect,
  reportCycleTypeId: true,
} satisfies Prisma.BusinessSelect;

const reportSummarySelect = {
  id: true,
  status: true,
  version: true,
  stepProgress: { select: { stepKey: true, status: true } },
} satisfies Prisma.ReportSelect;

const stepMutationSelect = {
  ...reportSummarySelect,
  period: {
    select: { startDate: true, submissionDeadline: true, archivedAt: true },
  },
} satisfies Prisma.ReportSelect;

const reportDetailSelect = {
  ...reportSummarySelect,
  businessId: true,
  periodId: true,
  createdAt: true,
  updatedAt: true,
  businessSnapshot: true,
  periodSnapshot: true,
  submittedAt: true,
  reviewedById: true,
  reviewedAt: true,
  reviewNote: true,
  // Step 1 (contract 6.1).
  reporterName: true,
  reporterTitle: true,
  reporterPhone: true,
  business: {
    select: {
      name: true,
      taxCode: true,
      address: true,
      zone: { select: { name: true } },
    },
  },
  productionInfo: {
    select: {
      businessSector: true,
      totalEmployees: true,
      fullTimeWorkers: true,
      seasonalWorkers: true,
      otherWorkers: true,
      materialsDescription: true,
      plantCapacity: true,
      plantCapacityUnit: true,
    },
  },
  resourceCost: {
    select: {
      waterSource: true,
      cleanWaterM3: true,
      electricityKwh: true,
      renewableEnergyKw: true,
      boilerCapacityTonPerHour: true,
      energyCostElectricityVnd: true,
      energyCostFuelVnd: true,
      recyclingRevenueVnd: true,
      environmentalDamageCost: true,
    },
  },
  fuelUsage: {
    select: { fuelName: true, quantity: true, unit: true },
    orderBy: { id: 'asc' },
  },
  // Step 2 (contract 6.2).
  environmentalCompliance: {
    select: {
      hasEia: true,
      hasEnvPermit: true,
      hasIso14001: true,
      hasCpRecp: true,
      hasPeriodicMonitoring: true,
      monitoringIntervalMonths: true,
      monitoringParameters: true,
      monitoringConnectedToZone: true,
    },
  },
  ecoReadiness: {
    select: {
      hasEcoZoneAwareness: true,
      interestLevel: true,
      willingToJoin: true,
      reasonNotWilling: true,
      needsFinancialSupport: true,
      needsTechSupport: true,
      needsPolicySupport: true,
    },
  },
  // Step 3 (contract 6.3). Child rows keep their insertion order.
  wastewater: {
    select: {
      flowRate: true,
      wwtpCapacity: true,
      operatingCost: true,
      connectionStatus: true,
      hasReuseDemand: true,
    },
  },
  wastewaterStageAllocations: {
    select: { stageName: true, percentage: true },
    orderBy: { id: 'asc' },
  },
  wastewaterTreatmentSystems: {
    select: { systemName: true, capacityM3PerDay: true },
    orderBy: { id: 'asc' },
  },
  wastewaterParameters: {
    select: {
      parameterName: true,
      unit: true,
      inputValue: true,
      outputValue: true,
      note: true,
    },
    orderBy: { id: 'asc' },
  },
  wastewaterReuse: {
    select: {
      desiredReuseVolumeM3PerDay: true,
      reusePurpose: true,
      reuseQualityType: true,
      reuseQualityOtherParams: true,
      maxAcceptableCostVndPerM3: true,
      pilotReadinessLevel: true,
      barrierCodes: true,
    },
  },
  // Steps 4 and 5 share solid_waste; each step reads only its own columns.
  solidWaste: {
    select: {
      ordinaryWasteTons: true,
      hazardousWasteTons: true,
      otherWasteTons: true,
      storageArea: true,
      hasExchangedByproducts: true,
      exchangeBarrierCodes: true,
      barrierProposal: true,
      sharePublicData: true,
      networkFeatureCodes: true,
    },
  },
  solidWasteDetails: {
    select: {
      wasteGroup: true,
      wasteType: true,
      quantityKgPerMonth: true,
      treatmentMethod: true,
    },
    orderBy: { id: 'asc' },
  },
  hazardousWasteRecyclables: {
    select: { wasteType: true, quantity: true, treatmentMethod: true },
    orderBy: { id: 'asc' },
  },
  wasteStorageEquipment: {
    select: {
      binType: true,
      ordinaryBinCount: true,
      hazardousBinCount: true,
      note: true,
    },
    orderBy: { id: 'asc' },
  },
  wasteCollections: {
    select: {
      wasteCategory: true,
      isCollected: true,
      collectorName: true,
      frequencyPeriod: true,
    },
  },
  // Step 5 (contract 6.5).
  byproductExchanges: {
    select: {
      partnerBusinessName: true,
      partnerProductionType: true,
      quantity: true,
      frequency: true,
      exchangeType: { select: { value: true } },
    },
    orderBy: { id: 'asc' },
  },
  secondaryMaterialNeeds: {
    select: { byproductType: true, purpose: true },
    orderBy: { id: 'asc' },
  },
  // Step 6 (contract 6.6).
  airEmissions: {
    select: {
      hasEmission: true,
      sourceCodes: true,
      flowRate: true,
      hasTreatmentSystem: true,
      treatmentTechnology: true,
      treatmentEfficiencyPercent: true,
      operatingCostMillionVndPerMonth: true,
      hasGhgCalculation: true,
      co2Emission: true,
      measureCodes: true,
      reductionPotentialPercent: true,
    },
  },
  airEmissionParameters: {
    select: { parameterName: true, value: true },
    orderBy: { id: 'asc' },
  },
  stepProgress: {
    select: {
      ...reportSummarySelect.stepProgress.select,
      draftData: true,
      completedAt: true,
      completedById: true,
    },
  },
} satisfies Prisma.ReportSelect;

const reportSubmitSelect = {
  ...reportDetailSelect,
  period: {
    select: {
      name: true,
      startDate: true,
      endDate: true,
      submissionDeadline: true,
      archivedAt: true,
    },
  },
} satisfies Prisma.ReportSelect;

const reportReopenSelect = {
  id: true,
  status: true,
  version: true,
} satisfies Prisma.ReportSelect;

const reportReviewSelect = {
  id: true,
  status: true,
  version: true,
  submittedById: true,
} satisfies Prisma.ReportSelect;

const reportHistorySelect = {
  id: true,
  status: true,
  submittedAt: true,
  reviewedAt: true,
  reviewNote: true,
  business: { select: { id: true, name: true } },
  period: {
    select: { id: true, name: true },
  },
  reviewedBy: { select: { id: true, fullName: true } },
} satisfies Prisma.ReportSelect;

const periodSelect = {
  id: true,
  name: true,
  startDate: true,
  endDate: true,
  archivedAt: true,
  submissionDeadline: true,
  cycleType: { select: { code: true } },
  reports: { select: reportSummarySelect },
} satisfies Prisma.ReportPeriodSelect;

export type ReportSetupBusinessRecord = Prisma.BusinessGetPayload<{
  select: typeof businessOptionSelect;
}>;

export type ReportSummaryRecord = Prisma.ReportGetPayload<{
  select: typeof reportSummarySelect;
}>;

export type ReportStepMutationRecord = Prisma.ReportGetPayload<{
  select: typeof stepMutationSelect;
}>;

export type ReportStepMutation = {
  command: ReportStepCommand;
  actor: ReportActor;
  operation: 'saveDraft' | 'complete';
};

export type ReportStepMutationApplyResult =
  { status: 'applied' } | { status: 'predicate_miss' };

export type ReportDetailRecord = Prisma.ReportGetPayload<{
  select: typeof reportDetailSelect;
}>;

export type ReportSubmitRecord = Prisma.ReportGetPayload<{
  select: typeof reportSubmitSelect;
}>;

export type ReportReopenRecord = Prisma.ReportGetPayload<{
  select: typeof reportReopenSelect;
}>;

export type ReportReviewRecord = Prisma.ReportGetPayload<{
  select: typeof reportReviewSelect;
}>;

export type ReportReviewQueueRecord = {
  id: number;
  version: number;
  status: 'under_review';
  submittedAt: Date;
  business: {
    id: number;
    name: string;
    zone: { id: number; name: string };
  };
  period: {
    id: number;
    name: string;
    startDate: Date;
    cycleType: string;
  };
  createdBy: { id: number; fullName: string } | null;
  submittedBy: { id: number; fullName: string };
};

type ReportHistoryRecord = Prisma.ReportGetPayload<{
  select: typeof reportHistorySelect;
}>;

type ReportHistoryCreator = { id: number; fullName: string } | null;

export type ReportHistoryPage = {
  items: ReportHistoryListItem[];
  total: number;
  counts: ReportHistoryCounts;
};

function emptyReportHistoryPage(): ReportHistoryPage {
  return {
    items: [],
    total: 0,
    counts: {
      all: 0,
      draft: 0,
      under_review: 0,
      approved: 0,
      rejected: 0,
      overdue: 0,
    },
  };
}

export type ReportSubmit = {
  command: ReportSubmitCommand;
  actor: ReportActor;
  now: Date;
};

export type ReportReopen = {
  command: ReportReopenCommand;
  actor: ReportActor;
  now: Date;
};

export type ReportReview = {
  command: ReportReviewCommand;
  actor: ReportActor;
  now: Date;
};

export type ReportSetupPeriodRecord = Prisma.ReportPeriodGetPayload<{
  select: typeof periodSelect;
}>;

type PeriodEligibility = {
  cycleScope: Prisma.ReportPeriodWhereInput;
  includeClosed: boolean;
  now: Date;
  calendarDate: Date;
};

/** Eligibility inputs of draft creation; the cycle scope is read in its transaction. */
export type DraftEligibility = Omit<PeriodEligibility, 'cycleScope'>;

/**
 * Re-reads the business cycle and its reported cycles with `transaction`, so
 * the period check sees the state the business row lock protects.
 */
async function findEligibleDraftPeriod(
  transaction: Prisma.TransactionClient,
  input: CreateReportDraftCommand,
  eligibility: DraftEligibility,
) {
  const business = await transaction.business.findUnique({
    where: { id: input.businessId },
    select: { reportCycleTypeId: true },
  });
  const cycleScope = cycleScopeWhere(
    business?.reportCycleTypeId ?? null,
    await findReportedCyclesByYear(transaction, input.businessId),
  );
  return transaction.reportPeriod.findFirst({
    where: {
      id: input.periodId,
      ...eligiblePeriodWhere({ ...eligibility, cycleScope }),
    },
    select: { id: true },
  });
}

type ReviewQueueRawRow = {
  id: number;
  version: number;
  status: 'under_review';
  submittedAt: Date;
  businessId: number;
  businessName: string;
  zoneId: number;
  zoneName: string;
  periodId: number;
  periodName: string;
  periodStartDate: Date;
  cycleType: string;
  submittedById: number;
  submittedByFullName: string;
};

type ReviewQueueAuditRow = {
  entityId: number;
  actor: { id: number; fullName: string } | null;
};

function reviewQueueWhereSql(
  query: ReportReviewQueueQuery,
  actor: ReportActor,
): Prisma.Sql {
  const predicates: Prisma.Sql[] = [
    Prisma.sql`r.status::text = 'under_review'`,
    Prisma.sql`b.deleted_at IS NULL`,
    Prisma.sql`r.submitted_at IS NOT NULL`,
  ];

  if (actor.role === 'data_entry') {
    predicates.push(
      Prisma.sql`r.submitted_by IS NOT NULL AND r.submitted_by <> ${actor.id}`,
    );
  }
  if (query.businessId !== undefined) {
    predicates.push(Prisma.sql`r.business_id = ${query.businessId}`);
  }
  if (query.submittedFrom !== undefined) {
    predicates.push(
      Prisma.sql`r.submitted_at >= ${new Date(query.submittedFrom)}`,
    );
  }
  if (query.submittedTo !== undefined) {
    predicates.push(
      Prisma.sql`r.submitted_at <= ${new Date(query.submittedTo)}`,
    );
  }
  if (query.search !== undefined && query.search.length > 0) {
    const search = `%${query.search}%`;
    predicates.push(Prisma.sql`
      (
        concat(
          'BC-',
          extract(year from p.start_date)::int,
          '-',
          c.code::text,
          '-',
          r.id::text
        ) ILIKE ${search}
        OR b.name ILIKE ${search}
        OR p.name ILIKE ${search}
      )
    `);
  }

  return Prisma.sql`WHERE ${Prisma.join(predicates, ' AND ')}`;
}

function eligiblePeriodWhere(
  input: PeriodEligibility,
): Prisma.ReportPeriodWhereInput {
  return {
    archivedAt: null,
    startDate: { lte: input.calendarDate },
    submissionDeadline: input.includeClosed
      ? { not: null }
      : { gte: input.now },
    // Wrapped in AND: the cycle scope filters startDate by year itself.
    AND: [input.cycleScope],
  };
}

function stepMutationBusinessScope(
  actor: ReportActor,
): Prisma.BusinessWhereInput {
  if (actor.role === 'business') {
    return {
      deletedAt: null,
      operatingStatus: 'active',
      user: {
        is: {
          id: actor.id,
          role: 'business',
          status: 'active',
          deletedAt: null,
        },
      },
    };
  }

  return { deletedAt: null };
}

function reviewReportScope(actor: ReportActor): Prisma.ReportWhereInput {
  return {
    business: { is: { deletedAt: null } },
    ...(actor.role === 'data_entry'
      ? {
          AND: [
            { submittedById: { not: null } },
            { submittedById: { not: actor.id } },
          ],
        }
      : {}),
  };
}

const REPORT_IDENTITY_CONSTRAINT = {
  index: 'reports_business_id_period_id_key',
  fields: ['business_id', 'period_id'],
} as const;

function reportCodeId(search: string | undefined): number | undefined {
  if (!search) return undefined;
  const match = search.match(/(?:^|-)\d+$/);
  if (!match) return undefined;
  const id = Number(match[0].replace(/^-/, ''));
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function reviewSummary(record: ReportHistoryRecord) {
  if (
    record.reviewedBy === null &&
    record.reviewedAt === null &&
    record.reviewNote === null
  ) {
    return null;
  }

  return {
    reviewer: record.reviewedBy,
    reviewedAt: record.reviewedAt?.toISOString() ?? null,
    note: record.reviewNote,
  };
}

function isReportIdentityConflict(error: unknown): boolean {
  return isUniqueViolationOn(error, REPORT_IDENTITY_CONSTRAINT);
}

@Injectable()
export class ReportsRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
  ) {}

  async findHistoryPage(
    query: ReportHistoryQuery,
    actor: ReportActor,
  ): Promise<ReportHistoryPage> {
    if (query.hasNewComments === true) {
      return {
        items: [],
        total: 0,
        counts: {
          all: 0,
          draft: 0,
          under_review: 0,
          approved: 0,
          rejected: 0,
          overdue: 0,
        },
      };
    }

    const createdEvents = await this.prisma.auditLog.findMany({
      where: {
        actorId: actor.id,
        action: REPORT_AUDIT_ACTIONS.created,
        entityType: 'report',
      },
      select: {
        entityId: true,
        actor: { select: { id: true, fullName: true } },
      },
    });
    const reportIds = createdEvents.map((event) => event.entityId);
    if (reportIds.length === 0) {
      return {
        items: [],
        total: 0,
        counts: {
          all: 0,
          draft: 0,
          under_review: 0,
          approved: 0,
          rejected: 0,
          overdue: 0,
        },
      };
    }

    const search = query.search?.trim();
    const parsedCodeId = reportCodeId(search);
    const baseWhere: Prisma.ReportWhereInput = {
      id: { in: reportIds },
      ...(query.businessId === undefined
        ? {}
        : { businessId: query.businessId }),
      ...(search
        ? {
            OR: [
              { business: { name: { contains: search, mode: 'insensitive' } } },
              { period: { name: { contains: search, mode: 'insensitive' } } },
              ...(parsedCodeId === undefined ? [] : [{ id: parsedCodeId }]),
            ],
          }
        : {}),
    };
    const where: Prisma.ReportWhereInput = {
      ...baseWhere,
      ...(query.status ? { status: query.status } : {}),
    };

    const [reports, total, groupedCounts, groupedSubmissions] =
      await Promise.all([
        this.prisma.report.findMany({
          where,
          select: reportHistorySelect,
          orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        this.prisma.report.count({ where }),
        this.prisma.report.groupBy({
          by: ['status'],
          where: baseWhere,
          _count: { _all: true },
        }),
        this.prisma.reportStatusHistory.groupBy({
          by: ['reportId'],
          where: { reportId: { in: reportIds }, toStatus: 'under_review' },
          _count: { _all: true },
        }),
      ]);

    const createdByByReportId = new Map<number, ReportHistoryCreator>(
      createdEvents.map((event) => [event.entityId, event.actor]),
    );
    const submissionCountByReportId = new Map(
      groupedSubmissions.map((group) => [group.reportId, group._count._all]),
    );
    const counts: ReportHistoryCounts = {
      all: 0,
      draft: 0,
      under_review: 0,
      approved: 0,
      rejected: 0,
      overdue: 0,
    };
    for (const group of groupedCounts) {
      counts[group.status] = group._count._all;
      counts.all += group._count._all;
    }

    return {
      items: reports.map((report) => ({
        id: report.id,
        business: report.business,
        period: { id: report.period.id, name: report.period.name },
        submissionNumber: Math.max(
          1,
          submissionCountByReportId.get(report.id) ?? 0,
        ),
        createdBy: createdByByReportId.get(report.id) ?? null,
        submittedAt: report.submittedAt?.toISOString() ?? null,
        status: report.status,
        review: reviewSummary(report),
        newCommentCount: 0,
      })),
      total,
      counts,
    };
  }

  async findBusinessHistoryPage(
    query: BusinessReportHistoryQuery,
    businessId: number,
  ): Promise<ReportHistoryPage | null> {
    const business = await this.prisma.business.findFirst({
      where: { id: businessId, deletedAt: null },
      select: { id: true },
    });
    if (!business) return null;

    const businessReports = await this.prisma.report.findMany({
      where: { businessId },
      select: { id: true },
    });
    const reportIds = businessReports.map((report) => report.id);
    if (reportIds.length === 0) return emptyReportHistoryPage();

    const createdEvents = await this.prisma.auditLog.findMany({
      where: {
        entityId: { in: reportIds },
        action: REPORT_AUDIT_ACTIONS.created,
        entityType: 'report',
      },
      select: {
        entityId: true,
        actor: { select: { id: true, fullName: true } },
      },
    });
    const createdReportIds = createdEvents.map((event) => event.entityId);
    if (createdReportIds.length === 0) return emptyReportHistoryPage();

    const search = query.search?.trim();
    const parsedCodeId = reportCodeId(search);
    const baseWhere: Prisma.ReportWhereInput = {
      id: { in: createdReportIds },
      businessId,
      ...(search
        ? {
            OR: [
              { period: { name: { contains: search, mode: 'insensitive' } } },
              ...(parsedCodeId === undefined ? [] : [{ id: parsedCodeId }]),
            ],
          }
        : {}),
    };
    const where: Prisma.ReportWhereInput = {
      ...baseWhere,
      ...(query.status ? { status: query.status } : {}),
    };

    const [reports, total, groupedCounts, groupedSubmissions] =
      await Promise.all([
        this.prisma.report.findMany({
          where,
          select: reportHistorySelect,
          orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        this.prisma.report.count({ where }),
        this.prisma.report.groupBy({
          by: ['status'],
          where: baseWhere,
          _count: { _all: true },
        }),
        this.prisma.reportStatusHistory.groupBy({
          by: ['reportId'],
          where: {
            reportId: { in: createdReportIds },
            toStatus: 'under_review',
          },
          _count: { _all: true },
        }),
      ]);

    const createdByByReportId = new Map<number, ReportHistoryCreator>(
      createdEvents.map((event) => [event.entityId, event.actor]),
    );
    const submissionCountByReportId = new Map(
      groupedSubmissions.map((group) => [group.reportId, group._count._all]),
    );
    const counts: ReportHistoryCounts = {
      all: 0,
      draft: 0,
      under_review: 0,
      approved: 0,
      rejected: 0,
      overdue: 0,
    };
    for (const group of groupedCounts) {
      counts[group.status] = group._count._all;
      counts.all += group._count._all;
    }

    return {
      items: reports.map((report) => ({
        id: report.id,
        business: report.business,
        period: { id: report.period.id, name: report.period.name },
        submissionNumber: Math.max(
          1,
          submissionCountByReportId.get(report.id) ?? 0,
        ),
        createdBy: createdByByReportId.get(report.id) ?? null,
        submittedAt: report.submittedAt?.toISOString() ?? null,
        status: report.status,
        review: reviewSummary(report),
        newCommentCount: 0,
      })),
      total,
      counts,
    };
  }

  listSetupBusinesses() {
    return this.prisma.business.findMany({
      where: { deletedAt: null },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: businessOptionSelect,
    });
  }

  findSetupBusiness(businessId: number) {
    return this.prisma.business.findFirst({
      where: { id: businessId, deletedAt: null },
      select: selectedBusinessSelect,
    });
  }

  async findOwnSetupBusiness(userId: number) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        role: 'business',
        status: 'active',
        deletedAt: null,
        business: { is: { deletedAt: null, operatingStatus: 'active' } },
      },
      select: { business: { select: selectedBusinessSelect } },
    });

    return user?.business ?? null;
  }

  findReportedCyclesByYear(businessId: number) {
    return findReportedCyclesByYear(this.prisma, businessId);
  }

  listSetupPeriods(input: PeriodEligibility & { businessId: number }) {
    return this.prisma.reportPeriod.findMany({
      where: eligiblePeriodWhere(input),
      orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
      select: {
        ...periodSelect,
        reports: {
          ...periodSelect.reports,
          where: { businessId: input.businessId },
          take: 1,
        },
      },
    });
  }

  // Reads are not restricted by period: closed and archived ones stay readable.
  findReportDetail(reportId: number, businessId?: number) {
    return this.prisma.report.findFirst({
      where: {
        id: reportId,
        ...(businessId !== undefined && { businessId }),
        business: { is: { deletedAt: null } },
      },
      select: reportDetailSelect,
    });
  }

  async findSubmitState(
    reportId: number,
    actor: ReportActor,
  ): Promise<ReportSubmitRecord | 'forbidden' | null> {
    const report = await this.prisma.report.findUnique({
      where: {
        id: reportId,
        business: { is: stepMutationBusinessScope(actor) },
      },
      select: reportSubmitSelect,
    });
    if (report) return report;

    const existing = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true },
    });
    return existing ? 'forbidden' : null;
  }

  async findReopenState(
    reportId: number,
    actor: ReportActor,
  ): Promise<ReportReopenRecord | 'forbidden' | null> {
    const report = await this.prisma.report.findUnique({
      where: {
        id: reportId,
        business: { is: stepMutationBusinessScope(actor) },
      },
      select: reportReopenSelect,
    });
    if (report) return report;

    const existing = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true },
    });
    return existing ? 'forbidden' : null;
  }

  async findReviewState(
    reportId: number,
    actor: ReportActor,
  ): Promise<ReportReviewRecord | 'forbidden' | null> {
    const report = await this.prisma.report.findFirst({
      where: { id: reportId, ...reviewReportScope(actor) },
      select: reportReviewSelect,
    });
    if (report) return report;

    const existing = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true },
    });
    return existing ? 'forbidden' : null;
  }

  async findReviewQueuePage(
    query: ReportReviewQueueQuery,
    actor: ReportActor,
    skip: number,
    take: number,
  ): Promise<ReportReviewQueueRecord[]> {
    const where = reviewQueueWhereSql(query, actor);
    const rows = await this.prisma.$queryRaw<ReviewQueueRawRow[]>(Prisma.sql`
      SELECT
        r.id,
        r.version,
        r.status::text AS status,
        r.submitted_at AS "submittedAt",
        b.id AS "businessId",
        b.name AS "businessName",
        z.id AS "zoneId",
        z.name AS "zoneName",
        p.id AS "periodId",
        p.name AS "periodName",
        p.start_date AS "periodStartDate",
        c.code::text AS "cycleType",
        submitted_by.id AS "submittedById",
        submitted_by.full_name AS "submittedByFullName"
      FROM reports r
      INNER JOIN businesses b ON b.id = r.business_id
      INNER JOIN industrial_zones z ON z.id = b.zone_id
      INNER JOIN report_periods p ON p.id = r.period_id
      INNER JOIN report_cycle_types c ON c.id = p.cycle_type_id
      INNER JOIN users submitted_by ON submitted_by.id = r.submitted_by
      ${where}
      ORDER BY r.submitted_at DESC, r.id DESC
      LIMIT ${take}
      OFFSET ${skip}
    `);

    if (rows.length === 0) return [];

    const auditRows = await this.prisma.auditLog.findMany({
      where: {
        action: REPORT_AUDIT_ACTIONS.created,
        entityType: 'report',
        entityId: { in: rows.map(({ id }) => id) },
      },
      orderBy: { createdAt: 'asc' },
      select: {
        entityId: true,
        actor: { select: { id: true, fullName: true } },
      },
    });
    const createdByByReportId = new Map(
      (auditRows as ReviewQueueAuditRow[]).map((row) => [
        row.entityId,
        row.actor,
      ]),
    );

    return rows.map((row) => ({
      id: row.id,
      version: row.version,
      status: row.status,
      submittedAt: row.submittedAt,
      business: {
        id: row.businessId,
        name: row.businessName,
        zone: { id: row.zoneId, name: row.zoneName },
      },
      period: {
        id: row.periodId,
        name: row.periodName,
        startDate: row.periodStartDate,
        cycleType: row.cycleType,
      },
      createdBy: createdByByReportId.get(row.id) ?? null,
      submittedBy: {
        id: row.submittedById,
        fullName: row.submittedByFullName,
      },
    }));
  }

  async countReviewQueue(
    query: ReportReviewQueueQuery,
    actor: ReportActor,
  ): Promise<number> {
    const where = reviewQueueWhereSql(query, actor);
    const rows = await this.prisma.$queryRaw<Array<{ count: bigint }>>(
      Prisma.sql`
        SELECT COUNT(*)::bigint AS count
        FROM reports r
        INNER JOIN businesses b ON b.id = r.business_id
        INNER JOIN report_periods p ON p.id = r.period_id
        INNER JOIN report_cycle_types c ON c.id = p.cycle_type_id
        ${where}
      `,
    );
    return Number(rows[0]?.count ?? 0);
  }

  async reviewWithAudit(
    input: ReportReview,
  ): Promise<ReportStepMutationApplyResult> {
    const { actor, command, now } = input;
    const run = async (
      transaction: Prisma.TransactionClient,
    ): Promise<ReportStepMutationApplyResult> => {
      const current = await transaction.report.findUnique({
        where: { id: command.reportId },
        select: { status: true },
      });
      if (!current) return { status: 'predicate_miss' };

      const { count } = await transaction.report.updateMany({
        where: {
          id: command.reportId,
          version: command.expectedVersion,
          status: 'under_review',
          ...reviewReportScope(actor),
        },
        data: {
          status: command.decision,
          version: { increment: 1 },
          reviewedById: actor.id,
          reviewedAt: now,
          reviewNote: command.comment ?? null,
        },
      });
      if (count === 0) return { status: 'predicate_miss' };

      await transaction.reportStatusHistory.create({
        data: {
          reportId: command.reportId,
          fromStatus: current.status,
          toStatus: command.decision,
          changedById: actor.id,
          note: command.comment ?? null,
        },
      });
      await this.audit.recordInTransaction(transaction, {
        actorId: actor.id,
        action:
          command.decision === 'approved'
            ? REPORT_AUDIT_ACTIONS.approved
            : REPORT_AUDIT_ACTIONS.rejected,
        entityType: 'report',
        entityId: command.reportId,
        metadata: {
          fromStatus: current.status,
          decision: command.decision,
          comment: command.comment ?? null,
        },
      });
      return { status: 'applied' };
    };

    for (let attempt = 0; ; attempt += 1) {
      try {
        return await this.prisma.$transaction(run, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (attempt >= 1 || !isSerializationConflict(error)) throw error;
      }
    }
  }

  async reopenWithAudit(
    input: ReportReopen,
  ): Promise<ReportStepMutationApplyResult> {
    const { actor, command } = input;
    const run = async (
      transaction: Prisma.TransactionClient,
    ): Promise<ReportStepMutationApplyResult> => {
      const current = await transaction.report.findUnique({
        where: { id: command.reportId },
        select: { status: true },
      });
      if (!current) return { status: 'predicate_miss' };

      const { count } = await transaction.report.updateMany({
        where: {
          id: command.reportId,
          version: command.expectedVersion,
          status: 'approved',
          business: { is: stepMutationBusinessScope(actor) },
        },
        data: { status: 'draft', version: { increment: 1 } },
      });
      if (count === 0) return { status: 'predicate_miss' };

      await transaction.reportStatusHistory.create({
        data: {
          reportId: command.reportId,
          fromStatus: current.status,
          toStatus: 'draft',
          changedById: actor.id,
          note: command.reason,
        },
      });
      await this.audit.recordInTransaction(transaction, {
        actorId: actor.id,
        action: REPORT_AUDIT_ACTIONS.reopened,
        entityType: 'report',
        entityId: command.reportId,
        metadata: { fromStatus: current.status, reason: command.reason },
      });
      return { status: 'applied' };
    };

    for (let attempt = 0; ; attempt += 1) {
      try {
        return await this.prisma.$transaction(run, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (attempt >= 1 || !isSerializationConflict(error)) throw error;
      }
    }
  }

  async submitWithAudit(
    input: ReportSubmit,
  ): Promise<ReportStepMutationApplyResult> {
    const { actor, command, now } = input;
    return this.prisma.$transaction(
      async (transaction) => {
        const current = await transaction.report.findUnique({
          where: { id: command.reportId },
          select: {
            status: true,
            business: { select: { name: true, taxCode: true, address: true } },
            period: { select: { name: true, startDate: true, endDate: true } },
          },
        });
        if (!current) return { status: 'predicate_miss' };

        const { count } = await transaction.report.updateMany({
          where: {
            id: command.reportId,
            version: command.expectedVersion,
            status: { in: [...EDITABLE_REPORT_STATUSES] },
            business: { is: stepMutationBusinessScope(actor) },
            period: {
              is: {
                archivedAt: null,
                startDate: { lte: reportCalendarDate(now) },
                submissionDeadline:
                  actor.role === 'business' ? { gte: now } : { not: null },
              },
            },
          },
          data: {
            status: 'under_review',
            submittedById: actor.id,
            submittedAt: now,
            reviewedById: null,
            reviewedAt: null,
            reviewNote: null,
            version: { increment: 1 },
            businessSnapshot: {
              name: current.business.name,
              taxCode: current.business.taxCode,
              address: current.business.address,
            },
            periodSnapshot: {
              name: current.period.name,
              startDate: current.period.startDate.toISOString().slice(0, 10),
              endDate: current.period.endDate.toISOString().slice(0, 10),
            },
          },
        });
        if (count === 0) return { status: 'predicate_miss' };

        await transaction.reportStatusHistory.create({
          data: {
            reportId: command.reportId,
            fromStatus: current.status,
            toStatus: 'under_review',
            changedById: actor.id,
          },
        });
        await this.audit.recordInTransaction(transaction, {
          actorId: actor.id,
          action: REPORT_AUDIT_ACTIONS.submitted,
          entityType: 'report',
          entityId: command.reportId,
          metadata: { fromStatus: current.status },
        });
        return { status: 'applied' };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async findStepMutationState(
    reportId: number,
    actor: ReportActor,
  ): Promise<ReportStepMutationRecord | 'forbidden' | null> {
    const report = await this.prisma.$transaction(
      (transaction) =>
        transaction.report.findUnique({
          where: {
            id: reportId,
            business: { is: stepMutationBusinessScope(actor) },
          },
          select: stepMutationSelect,
        }),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    if (report) return report;

    const existing = await this.prisma.report.findUnique({
      where: { id: reportId },
      select: { id: true },
    });
    return existing ? 'forbidden' : null;
  }

  applyStepMutation(
    input: ReportStepMutation,
    now: Date,
  ): Promise<ReportStepMutationApplyResult> {
    const { command, actor } = input;
    return this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.report.updateMany({
        where: {
          id: command.reportId,
          version: command.expectedVersion,
          status: { in: [...EDITABLE_REPORT_STATUSES] },
          business: { is: stepMutationBusinessScope(actor) },
          period: {
            is: {
              archivedAt: null,
              startDate: { lte: reportCalendarDate(now) },
              submissionDeadline:
                actor.role === 'business' ? { gte: now } : { not: null },
            },
          },
        },
        data: { version: { increment: 1 } },
      });
      if (count === 0) return { status: 'predicate_miss' };

      await this.writeStepMutation(transaction, input, now);
      return { status: 'applied' };
    });
  }

  private async writeStepMutation(
    transaction: Prisma.TransactionClient,
    input: ReportStepMutation,
    now: Date,
  ): Promise<void> {
    const step = REPORT_STEPS.find(
      ({ publicKey }) => publicKey === input.command.stepKey,
    );
    if (!step) throw new Error(`Missing report step ${input.command.stepKey}.`);

    if (input.operation === 'complete') {
      await normalizeReportStep(
        { transaction, reportId: input.command.reportId },
        input.command.stepKey,
        input.command.data,
      );
    }

    await transaction.reportStepProgress.update({
      where: {
        reportId_stepKey: {
          reportId: input.command.reportId,
          stepKey: step.internalKey,
        },
      },
      data: {
        status: input.operation === 'complete' ? 'completed' : 'draft',
        draftData:
          input.operation === 'complete'
            ? Prisma.DbNull
            : (input.command.data as Prisma.InputJsonValue),
        completedAt: input.operation === 'complete' ? now : null,
        completedById: input.operation === 'complete' ? input.actor.id : null,
      },
    });
    await this.audit.recordInTransaction(transaction, {
      actorId: input.actor.id,
      action:
        input.operation === 'complete'
          ? REPORT_AUDIT_ACTIONS.stepCompleted
          : REPORT_AUDIT_ACTIONS.stepDraftSaved,
      entityType: 'report',
      entityId: input.command.reportId,
      metadata: { stepKey: input.command.stepKey },
    });
  }

  /**
   * Returns null when the period is not eligible for the business. The
   * business row lock serializes this with cycle changes (contract 2.7).
   */
  async createOrFindDraftWithAudit(
    input: CreateReportDraftCommand,
    eligibility: DraftEligibility,
    event: AuditEventInput,
  ) {
    const lookup = {
      where: { businessId_periodId: input },
      select: reportSummarySelect,
    } satisfies Prisma.ReportFindUniqueArgs;

    try {
      return await this.prisma.$transaction(async (transaction) => {
        await lockBusinessRow(transaction, input.businessId);
        const period = await findEligibleDraftPeriod(
          transaction,
          input,
          eligibility,
        );
        if (!period) return null;

        const existing = await transaction.report.findUnique(lookup);
        if (existing) return { created: false, report: existing };

        const report = await transaction.report.create({
          data: {
            ...input,
            status: 'draft',
            stepProgress: {
              create: REPORT_STEPS.map(({ internalKey }) => ({
                stepKey: internalKey,
                status: 'draft',
                draftData: Prisma.DbNull,
              })),
            },
          },
          select: reportSummarySelect,
        });
        await this.audit.recordInTransaction(transaction, {
          ...event,
          entityId: report.id,
        });
        return { created: true, report };
      });
    } catch (error) {
      if (!isReportIdentityConflict(error)) throw error;

      // A failed PostgreSQL transaction is unusable. Read the winner after rollback.
      const existing = await this.prisma.report.findUnique(lookup);
      if (!existing) throw error;
      return { created: false, report: existing };
    }
  }
}
