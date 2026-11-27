import { Injectable } from '@nestjs/common';

import type {
  PlannedReportPeriod,
  ReportPeriod,
} from '@ecopark-hub/api-contract';

import type { UserRole } from '@generated/prisma/client.js';
import {
  formatIsoDate,
  getPeriodStatus,
  toPublicCycleCode,
} from '@shared/report-periods/period-rules.js';

import type {
  PlannedOutcome,
  ReportPeriodRecord,
} from './report-periods.repository.js';

@Injectable()
export class ReportPeriodsMapper {
  toPeriod(
    record: ReportPeriodRecord,
    now: Date,
    actorRole: UserRole,
  ): ReportPeriod {
    const isAdmin = actorRole === 'admin';
    const archived = record.archivedAt !== null;
    const unused = record._count.reports === 0;
    return {
      id: record.id,
      name: record.name,
      cycleType: toPublicCycleCode(record.cycleType.code),
      startDate: formatIsoDate(record.startDate),
      endDate: formatIsoDate(record.endDate),
      submissionDeadline: record.submissionDeadline?.toISOString() ?? null,
      status: getPeriodStatus(record, now),
      archivedAt: record.archivedAt?.toISOString() ?? null,
      archivedBy: record.archivedBy
        ? { id: record.archivedBy.id, fullName: record.archivedBy.fullName }
        : null,
      reportCount: record._count.reports,
      permissions: {
        canEditSchedule: isAdmin && unused && !archived,
        canDelete: isAdmin && unused,
        canArchive: isAdmin && !archived,
        canUnarchive: isAdmin && archived,
      },
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  toPlanned(planned: PlannedOutcome): PlannedReportPeriod {
    return {
      name: planned.name,
      cycleType: planned.cycleType,
      startDate: formatIsoDate(planned.startDate),
      endDate: formatIsoDate(planned.endDate),
      submissionDeadline: planned.submissionDeadline.toISOString(),
      outcome: planned.outcome,
      skipReason: planned.skipReason,
      conflictWithId: planned.conflictWithId,
    };
  }
}
