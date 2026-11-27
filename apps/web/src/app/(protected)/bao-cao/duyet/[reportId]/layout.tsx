import { Suspense } from 'react';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import {
  ReportReviewShell,
  ReportReviewSkeleton,
  ReportReviewUnavailable,
  getReviewAccess,
} from '@/features/report-review';
import { getReportReview } from '@/features/report-review/server';

export const metadata: Metadata = {
  title: 'Thẩm định báo cáo',
};

export default function ReportReviewLayout({
  children,
  params,
}: LayoutProps<'/bao-cao/duyet/[reportId]'>) {
  return (
    <Suspense fallback={<ReportReviewSkeleton />}>
      {params.then(async ({ reportId }) => {
        const result = await getReportReview(reportId);

        if (result.status === 'session_unavailable') {
          return <SessionUnavailable />;
        }

        if (result.status === 'not_found') {
          notFound();
        }

        const { detail } = result;

        if (getReviewAccess(detail.status) === 'not_submitted') {
          return <ReportReviewUnavailable statusLabel={detail.statusLabel} />;
        }

        return (
          <ReportReviewShell detail={detail}>{children}</ReportReviewShell>
        );
      })}
    </Suspense>
  );
}
