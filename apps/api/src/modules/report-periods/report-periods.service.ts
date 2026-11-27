import { Inject, Injectable } from '@nestjs/common';

import {
  type ArchiveReportPeriodRequest,
  type CreateReportPeriodRequest,
  ERROR_CATALOG,
  type GenerateReportPeriodsRequest,
  type GenerateReportPeriodsResponse,
  type ReportCycleTypeOption,
  type ReportPeriod,
  type ReportPeriodListQuery,
  type ReportPeriodStats,
  type ReportPeriodStatsQuery,
  type UpdateReportPeriodRequest,
  buildAnnualReportPeriods,
} from '@ecopark-hub/api-contract';

import type { UserRole } from '@generated/prisma/client.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';
import {
  endOfVnDay,
  parseIsoDate,
  toDbCycleCode,
  toPublicCycleCode,
} from '@shared/report-periods/period-rules.js';

import { ReportPeriodsMapper } from './report-periods.mapper.js';
import {
  type PeriodFailure,
  type PlannedPeriod,
  ReportPeriodsRepository,
} from './report-periods.repository.js';

function unknownCycleTypeError(path: string): AppError {
  return new AppError({
    code: ErrorCode.VALIDATION_ERROR,
    message: ERROR_CATALOG.VALIDATION_ERROR.message,
    status: 400,
    details: { issues: [{ path, message: 'Unknown cycle type' }] },
  });
}

function notFoundError(): AppError {
  return new AppError({
    code: ErrorCode.NOT_FOUND,
    message: 'Report period not found.',
    status: 404,
  });
}

/** Maps a repository outcome to the HTTP error of contract 4. */
function periodFailureError(failure: PeriodFailure): AppError {
  switch (failure.status) {
    case 'not_found':
      return notFoundError();
    case 'archived':
      return new AppError({
        code: ErrorCode.PERIOD_ARCHIVED,
        message: ERROR_CATALOG.PERIOD_ARCHIVED.message,
        status: 409,
      });
    case 'not_archived':
      return new AppError({
        code: ErrorCode.PERIOD_STATUS_INVALID,
        message: ERROR_CATALOG.PERIOD_STATUS_INVALID.message,
        status: 409,
      });
    case 'in_use':
      return new AppError({
        code: ErrorCode.PERIOD_IN_USE,
        message: ERROR_CATALOG.PERIOD_IN_USE.message,
        status: 409,
        ...(failure.reportCount === null
          ? {}
          : { details: { reportCount: failure.reportCount } }),
      });
    case 'overlap':
      return new AppError({
        code: ErrorCode.PERIOD_OVERLAP,
        message: ERROR_CATALOG.PERIOD_OVERLAP.message,
        status: 409,
        details: { conflicts: failure.conflicts },
      });
    case 'invalid_schedule':
      return new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: ERROR_CATALOG.VALIDATION_ERROR.message,
        status: 400,
        details: { issues: [{ path: failure.path, message: failure.message }] },
      });
  }
}

/** Returns the successful outcome, throwing the mapped error otherwise. */
function unwrap<T extends { status: string }>(
  outcome: T | PeriodFailure,
  success: T['status'],
): T {
  if (outcome.status === success) return outcome as T;
  throw periodFailureError(outcome as PeriodFailure);
}

export type ReportPeriodActor = { id: number; role: UserRole };

@Injectable()
export class ReportPeriodsService {
  constructor(
    @Inject(ReportPeriodsRepository)
    private readonly repository: ReportPeriodsRepository,
    @Inject(ReportPeriodsMapper) private readonly mapper: ReportPeriodsMapper,
  ) {}

  async list(query: ReportPeriodListQuery, actorRole: UserRole) {
    const now = new Date(Date.now());
    const { items, total } = await this.repository.list(query, now);
    return {
      items: items.map((item) => this.mapper.toPeriod(item, now, actorRole)),
      pagination: buildOffsetPaginationMeta(total, query),
    };
  }

  async listCycleTypes(): Promise<ReportCycleTypeOption[]> {
    const rows = await this.repository.listCycleTypes();
    return rows.map((row) => ({
      id: row.id,
      code: toPublicCycleCode(row.code),
      name: row.name,
      monthCount: row.monthCount,
    }));
  }

  stats(query: ReportPeriodStatsQuery): Promise<ReportPeriodStats> {
    return this.repository.stats(query, new Date(Date.now()));
  }

  async get(id: number, actorRole: UserRole): Promise<ReportPeriod> {
    const record = await this.repository.findById(id);
    if (!record) throw notFoundError();
    return this.mapper.toPeriod(record, new Date(Date.now()), actorRole);
  }

  async create(
    input: CreateReportPeriodRequest,
    actor: ReportPeriodActor,
  ): Promise<ReportPeriod> {
    const cycleType = await this.repository.findCycleType(
      toDbCycleCode(input.cycleType),
    );
    if (!cycleType) throw unknownCycleTypeError('cycleType');
    const outcome = await this.repository.createWithAudit(
      {
        name: input.name.trim(),
        cycleTypeId: cycleType.id,
        isSupplementary: input.cycleType === 'supplementary',
        startDate: parseIsoDate(input.startDate),
        endDate: parseIsoDate(input.endDate),
        submissionDeadline: endOfVnDay(
          input.submissionDeadlineDate ?? input.endDate,
        ),
      },
      actor.id,
    );
    const { period } = unwrap(outcome, 'saved');
    return this.mapper.toPeriod(period, new Date(Date.now()), actor.role);
  }

  /**
   * Splits the year per cycle (contract 3.4) and lets the repository skip or
   * reject conflicts. 201 when at least one period is created, otherwise 200
   * (dry run or everything skipped).
   */
  async generate(
    input: GenerateReportPeriodsRequest,
    actor: ReportPeriodActor,
  ): Promise<{ status: 200 | 201; body: GenerateReportPeriodsResponse }> {
    const cycleTypes = await this.repository.findCycleTypes(
      input.cycleTypes.map(toDbCycleCode),
    );
    const idByCode = new Map(cycleTypes.map((type) => [type.code, type.id]));
    const planned = buildAnnualReportPeriods(input.year, input.cycleTypes).map(
      (plan): PlannedPeriod => {
        const cycleTypeId = idByCode.get(toDbCycleCode(plan.cycleType));
        if (cycleTypeId === undefined) {
          throw unknownCycleTypeError('cycleTypes');
        }
        return {
          name: plan.name,
          cycleType: plan.cycleType,
          cycleTypeId,
          startDate: parseIsoDate(plan.startDate),
          endDate: parseIsoDate(plan.endDate),
          submissionDeadline: endOfVnDay(plan.endDate),
        };
      },
    );
    const result = unwrap(
      await this.repository.generateWithAudit(input, planned, actor.id),
      'generated',
    );
    const now = new Date(Date.now());
    return {
      status: result.created.length > 0 ? 201 : 200,
      body: {
        created: result.created.map((record) =>
          this.mapper.toPeriod(record, now, actor.role),
        ),
        planned: result.planned.map((item) => this.mapper.toPlanned(item)),
      },
    };
  }

  async update(
    id: number,
    input: UpdateReportPeriodRequest,
    actor: ReportPeriodActor,
  ): Promise<ReportPeriod> {
    const { period } = unwrap(
      await this.repository.updateWithAudit(id, input, actor.id),
      'saved',
    );
    return this.mapper.toPeriod(period, new Date(Date.now()), actor.role);
  }

  async archive(
    id: number,
    input: ArchiveReportPeriodRequest,
    actor: ReportPeriodActor,
  ): Promise<ReportPeriod> {
    const { period } = unwrap(
      await this.repository.archiveWithAudit(id, actor.id, input.reason),
      'saved',
    );
    return this.mapper.toPeriod(period, new Date(Date.now()), actor.role);
  }

  async unarchive(id: number, actor: ReportPeriodActor): Promise<ReportPeriod> {
    const { period } = unwrap(
      await this.repository.unarchiveWithAudit(id, actor.id),
      'saved',
    );
    return this.mapper.toPeriod(period, new Date(Date.now()), actor.role);
  }

  async delete(id: number, actor: ReportPeriodActor): Promise<void> {
    unwrap(await this.repository.deleteWithAudit(id, actor.id), 'deleted');
  }
}
