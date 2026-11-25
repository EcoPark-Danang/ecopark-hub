import { Suspense } from 'react';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import {
  REPORTING_STEPS,
  ReportStepContent,
  ReportStepSkeleton,
} from '@/features/business-portal';

export const metadata: Metadata = {
  title: 'Nộp báo cáo',
};

type ReportingStepPageProps = {
  params: Promise<{ step: string }>;
  searchParams: Promise<{ reportId?: string | string[] }>;
};

export default function ReportingStepPage({
  params,
  searchParams,
}: ReportingStepPageProps) {
  return (
    <Suspense fallback={<ReportStepSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ step }, { reportId }]) => {
        const reportingStep = REPORTING_STEPS.find(
          (candidate) => candidate.routeSegment === step,
        );

        if (!reportingStep) {
          notFound();
        }

        return (
          <ReportStepContent
            reportIdParam={reportId}
            stepKey={reportingStep.key}
          />
        );
      })}
    </Suspense>
  );
}
