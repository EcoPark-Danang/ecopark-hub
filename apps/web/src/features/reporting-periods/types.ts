export type ReportingCycleType =
  | 'annual'
  | 'semiannual'
  | 'fourMonthly'
  | 'quarterly'
  | 'bimonthly'
  | 'monthly'
  | 'supplementary';

export type ReportingPeriodStatus = 'open' | 'upcoming' | 'closed';

export type ReportingPeriodStatusFilter = 'all' | ReportingPeriodStatus;

export type ReportingPeriod = {
  id: number;
  name: string;
  cycleType: ReportingCycleType;
  status: ReportingPeriodStatus;
  /** ISO date (YYYY-MM-DD). */
  startDate: string;
  /** ISO date (YYYY-MM-DD). */
  endDate: string;
};

/** A reporting period that has not been persisted yet. */
export type NewReportingPeriod = Omit<ReportingPeriod, 'id' | 'status'>;

/** Cycle types that the annual generator can create automatically. */
export type RecurringCycleType = Exclude<ReportingCycleType, 'supplementary'>;

export type ReportingPeriodSummary = {
  openCount: number;
  averageIntakeDays: number;
  completedThisYear: number;
};

// Contract types. The legacy `Reporting*` types above remain only until the
// UI components migrate to these (removed in a follow-up task).
export type {
  CreateReportPeriodRequest,
  GenerateReportPeriodsRequest,
  GenerateReportPeriodsResponse,
  ReportCycleType,
  ReportPeriod,
  ReportPeriodStats,
  ReportPeriodStatus,
  UpdateReportPeriodRequest,
} from '@ecopark-hub/api-contract';
