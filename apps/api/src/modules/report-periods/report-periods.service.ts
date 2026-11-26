import { Inject, Injectable } from '@nestjs/common';

import type {
  ReportPeriod,
  ReportPeriodListQuery,
  ReportPeriodStats,
  ReportPeriodStatsQuery,
} from '@ecopark-hub/api-contract';

import type { UserRole } from '@generated/prisma/client.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import { buildOffsetPaginationMeta } from '@shared/pagination/pagination.helpers.js';

import { ReportPeriodsMapper } from './report-periods.mapper.js';
import { ReportPeriodsRepository } from './report-periods.repository.js';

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
}
