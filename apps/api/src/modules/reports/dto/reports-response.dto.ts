import type {
  ReportCycleType,
  ReportDetail,
  ReportPeriodStatus,
  ReportReviewQueueItem,
  ReportStatus,
  ReportStepKey,
  ReportSummary,
} from '@ecopark-hub/api-contract';

export type { ReportPeriodStatus };

export type ReportSetupBusinessItem = {
  id: number;
  name: string;
  taxCode: string;
};

export type ReportSetupPeriodItem = {
  id: number;
  name: string;
  cycleType: ReportCycleType;
  startDate: string;
  endDate: string;
  submissionDeadline: string | null;
  status: ReportPeriodStatus;
  archivedAt: string | null;
  report: ReportSummary | null;
};

export type ReportSetupResult = {
  businesses: ReportSetupBusinessItem[];
  periods: ReportSetupPeriodItem[];
};

export type ReportDraftResumeResult = {
  created: boolean;
  summary: ReportSummary;
};

export type ReportDetailResult = {
  detail: ReportDetail;
  /** Steps whose stored draft could not be read. */
  discardedDrafts: ReportStepKey[];
};

export type { ReportStatus, ReportStepKey, ReportSummary };
export type { ReportReviewQueueItem };
