import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import {
  ReviewStepContent,
  findReviewStepBySegment,
} from '@/features/report-review';

/**
 * Only picks the step: the layout loads the report once and the content reads
 * it from context, so switching steps makes no extra API call.
 */
export default function ReportReviewStepPage({
  params,
}: PageProps<'/bao-cao/duyet/[reportId]/[step]'>) {
  return (
    <Suspense fallback={null}>
      {params.then(({ step }) => {
        const reviewStep = findReviewStepBySegment(step);

        if (!reviewStep) {
          notFound();
        }

        return <ReviewStepContent stepKey={reviewStep.key} />;
      })}
    </Suspense>
  );
}
