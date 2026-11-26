import type {
  ReportDetail,
  ReportReviewQueueItem,
  ReportStatus,
  ReportStepKey,
  ReportSummary,
} from '@ecopark-hub/api-contract';

export type ReportPeriodStatus =
  'archived' | 'configuration_required' | 'upcoming' | 'closed' | 'open';

export type ReportSetupBusinessItem = {
  id: number;
  name: string;
  taxCode: string;
};

export type ReportSetupPeriodItem = {
  id: number;
  name: string;
  cycleType: string;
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
