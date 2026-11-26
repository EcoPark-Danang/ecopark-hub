import { Inject, Injectable } from '@nestjs/common';

import {
  type CreateReportPeriodRequest,
  ERROR_CATALOG,
  type ReportPeriod,
  type ReportPeriodListQuery,
  type ReportPeriodStats,
  type ReportPeriodStatsQuery,
  type UpdateReportPeriodRequest,
} from '@ecopark-hub/api-contract';

import type { UserRole } from '@generated/prisma/client.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';
import {
  endOfVnDay,
  parseIsoDate,
  toDbCycleCode,
} from '@shared/report-periods/period-rules.js';

import { ReportPeriodsMapper } from './report-periods.mapper.js';
import { ReportPeriodsRepository } from './report-periods.repository.js';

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

  stats(query: ReportPeriodStatsQuery): Promise<ReportPeriodStats> {
    return this.repository.stats(query, new Date(Date.now()));
  }

  async get(id: number, actorRole: UserRole): Promise<ReportPeriod> {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        message: 'Report period not found.',
        status: 404,
      });
    }
    return this.mapper.toPeriod(record, new Date(Date.now()), actorRole);
  }

  async create(
    input: CreateReportPeriodRequest,
    actor: ReportPeriodActor,
  ): Promise<ReportPeriod> {
    const cycleType = await this.repository.findCycleType(
      toDbCycleCode(input.cycleType),
    );
    if (!cycleType) {
      throw new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        message: ERROR_CATALOG.VALIDATION_ERROR.message,
        status: 400,
        details: {
          issues: [{ path: 'cycleType', message: 'Unknown cycle type' }],
        },
      });
    }
    const record = await this.repository.createWithAudit(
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
    return this.mapper.toPeriod(record, new Date(Date.now()), actor.role);
  }

  async update(
    id: number,
    input: UpdateReportPeriodRequest,
    actor: ReportPeriodActor,
  ): Promise<ReportPeriod> {
    const record = await this.repository.updateWithAudit(id, input, actor.id);
    return this.mapper.toPeriod(record, new Date(Date.now()), actor.role);
  }
}
