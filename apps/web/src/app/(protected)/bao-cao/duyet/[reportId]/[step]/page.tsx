import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { Skeleton } from '@/components/ui/skeleton';
import {
  ReviewStep1GeneralProduction,
  ReviewStepPlaceholder,
  findReviewStepBySegment,
} from '@/features/report-review';
import { getReportReview } from '@/features/report-review/server';

function ReviewStepContentSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <Skeleton className="h-52 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export default function ReportReviewStepPage({
  params,
}: PageProps<'/bao-cao/duyet/[reportId]/[step]'>) {
  return (
    <Suspense fallback={<ReviewStepContentSkeleton />}>
      {params.then(async ({ reportId, step }) => {
        const reviewStep = findReviewStepBySegment(step);
        const detail = reviewStep ? await getReportReview(reportId) : null;

        if (!reviewStep || !detail) {
          notFound();
        }

        if (reviewStep.key === 'general-production') {
          return (
            <ReviewStep1GeneralProduction
              data={detail.steps['general-production']}
            />
          );
        }

        return <ReviewStepPlaceholder stepLabel={reviewStep.title} />;
      })}
    </Suspense>
  );
}
