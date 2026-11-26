'use client';

import { createContext, useContext } from 'react';

import type { ReportReviewDetail } from '../types';

const ReportReviewContext = createContext<ReportReviewDetail | null>(null);

/**
 * The report detail is loaded once by the review layout. Step pages read it
 * from here, so moving between steps does not call the API again.
 */
export const ReportReviewProvider = ReportReviewContext.Provider;

export function useReportReview(): ReportReviewDetail {
  const detail = useContext(ReportReviewContext);

  if (!detail) {
    throw new Error('useReportReview must be used inside ReportReviewShell.');
  }

  return detail;
}
