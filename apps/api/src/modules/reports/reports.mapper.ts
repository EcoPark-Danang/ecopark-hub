import { Injectable } from '@nestjs/common';

import type { ReportSummary } from '@ecopark-hub/api-contract';

import { REPORT_STEPS } from './reports.constants.js';
import type {
  ReportSetupBusinessRecord,
  ReportSetupPeriodRecord,
  ReportSummaryRecord,
} from './reports.repository.js';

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
