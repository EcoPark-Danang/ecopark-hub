import { Suspense } from 'react';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import {
  ReportReviewShell,
  ReportReviewSkeleton,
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
        const detail = await getReportReview(reportId);

        if (!detail) {
          notFound();
        }

        return (
          <ReportReviewShell detail={detail}>{children}</ReportReviewShell>
        );
      })}
    </Suspense>
  );
}
