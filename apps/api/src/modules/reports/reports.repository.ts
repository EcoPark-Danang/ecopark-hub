import { Inject, Injectable } from '@nestjs/common';

import { Prisma } from '@generated/prisma/client.js';
import {
  type AuditEventInput,
  AuditLogService,
} from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';

import type { CreateReportDraftDto } from './dto/create-report-draft.dto.js';
import { REPORT_STEPS } from './reports.constants.js';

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

const reportDetailSelect = {
  ...reportSummarySelect,
  businessId: true,
  periodId: true,
  createdAt: true,
  updatedAt: true,
  submittedAt: true,
  reviewedAt: true,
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

export type ReportDetailRecord = Prisma.ReportGetPayload<{
  select: typeof reportDetailSelect;
}>;

export type ReportSetupPeriodRecord = Prisma.ReportPeriodGetPayload<{
  select: typeof periodSelect;
}>;

type PeriodEligibility = {
  cycleTypeId: number;
  includeClosed: boolean;
  now: Date;
  calendarDate: Date;
};

function eligiblePeriodWhere(
  input: PeriodEligibility,
): Prisma.ReportPeriodWhereInput {
  return {
    cycleTypeId: input.cycleTypeId,
    archivedAt: null,
    startDate: { lte: input.calendarDate },
    submissionDeadline: input.includeClosed
      ? { not: null }
      : { gte: input.now },
  };
}

function isReportIdentityConflict(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }

  // Prisma's PostgreSQL adapter exposes the constraint under the driver cause.
  const meta = error.meta as
    | {
        target?: unknown;
        driverAdapterError?: {
          cause?: { constraint?: { fields?: unknown; index?: unknown } };
        };
      }
    | undefined;
  const constraint = meta?.driverAdapterError?.cause?.constraint;
  const target = constraint?.fields ?? constraint?.index ?? meta?.target;
  return (
    target === 'reports_business_id_period_id_key' ||
    (Array.isArray(target) &&
      target.length === 2 &&
      target.includes('business_id') &&
      target.includes('period_id'))
  );
}

const reportDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Prisma represents PostgreSQL DATE values as UTC midnight. Encode the local
// reporting date the same way before filtering startDate.
export function reportCalendarDate(now: Date): Date {
  const parts = reportDateFormatter.formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
}

@Injectable()
export class ReportsRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
  ) {}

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

  findEligiblePeriod(periodId: number, input: PeriodEligibility) {
    return this.prisma.reportPeriod.findFirst({
      where: { id: periodId, ...eligiblePeriodWhere(input) },
      select: { id: true },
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

  async createOrFindDraftWithAudit(
    input: CreateReportDraftDto,
    event: AuditEventInput,
  ) {
    const lookup = {
      where: { businessId_periodId: input },
      select: reportSummarySelect,
    } satisfies Prisma.ReportFindUniqueArgs;

    try {
      return await this.prisma.$transaction(async (transaction) => {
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
