import { Suspense } from 'react';

import type { Metadata } from 'next';

import {
  BusinessReportHistoryPageContent,
  BusinessReportHistoryPageSkeleton,
} from '@/features/report-history';

export const metadata: Metadata = { title: 'Lịch sử báo cáo' };

type BusinessReportHistoryPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function BusinessReportHistoryPage({
  searchParams,
}: BusinessReportHistoryPageProps) {
  return (
    <Suspense fallback={<BusinessReportHistoryPageSkeleton />}>
      {searchParams.then((resolvedSearchParams) => (
        <BusinessReportHistoryPageContent searchParams={resolvedSearchParams} />
      ))}
    </Suspense>
  );
}
