import { Suspense } from 'react';

import { redirect } from 'next/navigation';

import { REVIEW_STEPS } from '@/features/report-review';

export default function ReportReviewIndexPage({
  params,
}: PageProps<'/bao-cao/duyet/[reportId]'>) {
  return (
    <Suspense fallback={null}>
      {params.then(({ reportId }) => {
        redirect(`/bao-cao/duyet/${reportId}/${REVIEW_STEPS[0].routeSegment}`);
      })}
    </Suspense>
  );
}
