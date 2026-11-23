import type { ReportDetail } from '@ecopark-hub/api-contract';

import type { ReportDetailResult } from './dto/reports-response.dto.js';
import type { ReportDetailRecord as RepositoryReportDetailRecord } from './reports.repository.js';

export type ReportActor = { id: number; role: string };

export type ReportDetailRecord = RepositoryReportDetailRecord;

// The report detail implementation supplies these interfaces to the GET
// handler and to both mutation handlers for their post-transaction reads.
export interface ReportDetailReader {
  getDetail(
    reportId: number,
    actor: ReportActor,
  ): Promise<ReportDetailResult | ReportDetail>;
}

export interface ReportDetailRepository {
  findDetailById(
    reportId: number,
    actor: ReportActor,
  ): Promise<ReportDetailRecord | null>;
}

export interface ReportDetailMapper {
  toDetail(record: ReportDetailRecord): ReportDetailResult;
}
