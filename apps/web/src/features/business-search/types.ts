export type BusinessKind = 'domestic' | 'fdi';

export type WasteSource = 'water' | 'solid' | 'air';

export type SearchReportStatus =
  'under_review' | 'approved' | 'rejected' | 'overdue' | 'draft';

export type QuarterKey = 'q1' | 'q2' | 'q3' | 'q4';

export type BusinessSearchResult = {
  id: string;
  name: string;
  taxCode: string;
  reportCode: string;
  kind: BusinessKind;
  zone: string;
  industry: string;
  wasteSources: readonly WasteSource[];
  /** Declared total waste for the period, in tonnes per year. */
  totalWasteTonnes: number;
  reportStatus: SearchReportStatus;
  /** ISO date (YYYY-MM-DD) of the report the row reflects. */
  reportedOn: string;
  exceededIndicatorCount: number;
  unreadCommentCount: number;
};

export type BusinessKindFilter = 'all' | BusinessKind;
export type ThresholdDirection = 'above' | 'below';
export type ThresholdUnit = 'tonnes' | 'kilograms';
export type TimeMode = 'period' | 'range';
export type PeriodType = 'year' | QuarterKey;

export type BusinessSearchFilters = {
  zones: readonly string[];
  industries: readonly string[];
  kind: BusinessKindFilter;
  wasteSources: readonly WasteSource[];
  threshold: {
    direction: ThresholdDirection;
    /** Raw input text; empty means "no threshold". */
    value: string;
    unit: ThresholdUnit;
  };
  time: {
    mode: TimeMode;
    periodType: PeriodType;
    year: number;
    /** ISO dates (YYYY-MM-DD); empty means open-ended. */
    from: string;
    to: string;
  };
  statuses: readonly SearchReportStatus[];
  unreadCommentsOnly: boolean;
};
