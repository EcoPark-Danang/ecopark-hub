import type { ReportPeriodStatus } from '@ecopark-hub/api-contract';

export type ReportingPeriodStatusFilter = 'all' | ReportPeriodStatus;

export type {
  CreateReportPeriodRequest,
  GenerateReportPeriodsRequest,
  GenerateReportPeriodsResponse,
  PlannedReportPeriod,
  RecurringReportCycleType,
  ReportCycleType,
  ReportPeriod,
  ReportPeriodSkipReason,
  ReportPeriodStats,
  ReportPeriodStatus,
  UpdateReportPeriodRequest,
} from '@ecopark-hub/api-contract';
