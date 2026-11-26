import { Injectable } from '@nestjs/common';

import type {
  ReportDetail,
  ReportReviewQueueItem,
  ReportStepKey,
  ReportSummary,
} from '@ecopark-hub/api-contract';

import type { ReportDetailResult } from './dto/reports-response.dto.js';
import { REPORT_STEPS } from './reports.constants.js';
import type {
  ReportDetailRecord,
  ReportReviewQueueRecord,
  ReportSetupBusinessRecord,
  ReportSetupPeriodRecord,
  ReportSummaryRecord,
} from './reports.repository.js';
import { COMPLETED_SECTION_READERS } from './sections/index.js';

function getPeriodStatus(
  period: ReportSetupPeriodRecord,
  now: Date,
  calendarDate: Date,
) {
  if (period.archivedAt) return 'archived';
  if (!period.submissionDeadline) return 'configuration_required';
  if (period.startDate > calendarDate) return 'upcoming';
  return now > period.submissionDeadline ? 'closed' : 'open';
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toBusinessSnapshot(value: unknown): ReportDetail['businessSnapshot'] {
  if (!isJsonObject(value)) return null;
  if (
    typeof value.name !== 'string' ||
    typeof value.taxCode !== 'string' ||
    (value.address !== null && typeof value.address !== 'string')
  ) {
    return null;
  }
  return {
    name: value.name,
    taxCode: value.taxCode,
    address: value.address,
  };
}

function toPeriodSnapshot(value: unknown): ReportDetail['periodSnapshot'] {
  if (!isJsonObject(value)) return null;
  if (
    typeof value.name !== 'string' ||
    typeof value.startDate !== 'string' ||
    typeof value.endDate !== 'string'
  ) {
    return null;
  }
  return {
    name: value.name,
    startDate: value.startDate,
    endDate: value.endDate,
  };
}

@Injectable()
export class ReportsMapper {
  toSetupBusiness({ id, name, taxCode }: ReportSetupBusinessRecord) {
    return { id, name, taxCode };
  }

  toSetupPeriod(
    period: ReportSetupPeriodRecord,
    now: Date,
    calendarDate: Date,
  ) {
    return {
      id: period.id,
      name: period.name,
      cycleType:
        period.cycleType.code === 'semi_annual'
          ? 'biannual'
          : period.cycleType.code,
      startDate: period.startDate.toISOString().slice(0, 10),
      endDate: period.endDate.toISOString().slice(0, 10),
      submissionDeadline: period.submissionDeadline?.toISOString() ?? null,
      status: getPeriodStatus(period, now, calendarDate),
      archivedAt: period.archivedAt?.toISOString() ?? null,
      report: period.reports[0] ? this.toSummary(period.reports[0]) : null,
    };
  }

  toReviewQueueItem(report: ReportReviewQueueRecord): ReportReviewQueueItem {
    return {
      id: report.id,
      business: report.business,
      period: { id: report.period.id, name: report.period.name },
      createdBy: report.createdBy,
      submittedBy: report.submittedBy,
      submittedAt: report.submittedAt.toISOString(),
      status: report.status,
      version: report.version,
    };
  }

  toDetail(report: ReportDetailRecord): ReportDetailResult {
    const summary = this.toSummary(report);
    const rowByStep = new Map(
      report.stepProgress.map((row) => [row.stepKey, row]),
    );
    const progress = {} as ReportDetail['progress'];
    const sections = {} as ReportDetail['sections'];
    const discardedDrafts: ReportStepKey[] = [];

    for (const { publicKey, internalKey } of REPORT_STEPS) {
      const row = rowByStep.get(internalKey);
      if (!row) continue; // Unreachable: toSummary rejects incomplete progress.

      progress[publicKey] = {
        status: row.status,
        completedAt: row.completedAt?.toISOString() ?? null,
        completedById: row.completedById,
      };
      if (row.status === 'completed') {
        sections[publicKey] = COMPLETED_SECTION_READERS[publicKey](report);
        continue;
      }

      sections[publicKey] = null;
      // A null draft is an untouched step, not an unreadable one.
      if (row.draftData === null) continue;
      // TODO: parse with the step draft schema once it exists (contract 6).
      if (isJsonObject(row.draftData)) sections[publicKey] = row.draftData;
      else discardedDrafts.push(publicKey);
    }

    return {
      detail: {
        ...summary,
        businessId: report.businessId,
        periodId: report.periodId,
        progress,
        businessSnapshot: toBusinessSnapshot(report.businessSnapshot),
        periodSnapshot: toPeriodSnapshot(report.periodSnapshot),
        sections,
        createdAt: report.createdAt.toISOString(),
        updatedAt: report.updatedAt.toISOString(),
        submittedAt: report.submittedAt?.toISOString() ?? null,
        reviewedById: report.reviewedById,
        reviewedAt: report.reviewedAt?.toISOString() ?? null,
        reviewNote: report.reviewNote,
      },
      discardedDrafts,
    };
  }

  toSummary({
    id,
    status,
    version,
    stepProgress,
  }: ReportSummaryRecord): ReportSummary {
    const statusByStep = new Map(
      stepProgress.map((step) => [step.stepKey, step.status]),
    );
    // An incomplete set indicates that the progress backfill invariant failed.
    // Let the exception filter log it and return a generic server error.
    if (
      REPORT_STEPS.some(({ internalKey }) => !statusByStep.has(internalKey))
    ) {
      throw new Error(`Report ${id} is missing required step progress rows.`);
    }

    const completedSteps = REPORT_STEPS.filter(
      ({ internalKey }) => statusByStep.get(internalKey) === 'completed',
    ).map(({ publicKey }) => publicKey);
    const currentStep =
      REPORT_STEPS.find(
        ({ internalKey }) => statusByStep.get(internalKey) === 'draft',
      )?.publicKey ?? null;

    return { id, status, version, currentStep, completedSteps };
  }
}
