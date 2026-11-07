import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { REPORTING_STEPS } from '@/features/business-portal';
import { ModulePlaceholder } from '@/features/navigation';

export const metadata: Metadata = {
  title: 'Nộp báo cáo',
};

export default async function ReportingStepPage({
  params,
}: {
  params: Promise<{ step: string }>;
}) {
  const { step } = await params;
  const reportingStep = REPORTING_STEPS.find(
    (candidate) => candidate.routeSegment === step,
  );

  if (!reportingStep) {
    notFound();
  }

  return (
    <ModulePlaceholder
      description={`Bước ${reportingStep.label} trong quy trình báo cáo 9 bước sẽ được hoàn thiện theo schema nghiệp vụ.`}
      sectionLabel="Báo cáo"
      title={reportingStep.label}
    />
  );
}
