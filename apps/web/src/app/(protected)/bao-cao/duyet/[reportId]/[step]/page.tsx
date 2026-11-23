import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { Skeleton } from '@/components/ui/skeleton';
import {
  ReviewStep1GeneralProduction,
  ReviewStep2EnvironmentEcoIndustrial,
  ReviewStep3WastewaterReuse,
  ReviewStep4SolidWaste,
  ReviewStep5ByproductExchange,
  ReviewStep6Emissions,
  ReviewStep6EmissionsPreview,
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

        if (reviewStep.key === 'environment-eco-industrial') {
          return (
            <ReviewStep2EnvironmentEcoIndustrial
              data={detail.steps['environment-eco-industrial']}
            />
          );
        }

        if (reviewStep.key === 'wastewater-reuse') {
          return (
            <ReviewStep3WastewaterReuse
              data={detail.steps['wastewater-reuse']}
            />
          );
        }

        if (reviewStep.key === 'solid-waste') {
          return <ReviewStep4SolidWaste data={detail.steps['solid-waste']} />;
        }

        if (reviewStep.key === 'byproduct-exchange') {
          return (
            <ReviewStep5ByproductExchange
              data={detail.steps['byproduct-exchange']}
            />
          );
        }

        if (reviewStep.key === 'emissions') {
          // TEMPORARY: state preview panel for development only.
          return process.env.NODE_ENV === 'production' ? (
            <ReviewStep6Emissions data={detail.steps.emissions} />
          ) : (
            <ReviewStep6EmissionsPreview data={detail.steps.emissions} />
          );
        }

        return <ReviewStepPlaceholder stepLabel={reviewStep.title} />;
      })}
    </Suspense>
  );
}
