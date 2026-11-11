import { Suspense } from 'react';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ModulePlaceholder } from '@/features/navigation';
import {
  REPORTING_STEPS,
  Step1GeneralProduction,
  Step2EnvEcoIndustrial,
  Step3WastewaterReuse,
  Step4SolidWaste,
  Step5ByproductExchange,
  Step6Emissions,
} from '@/features/nop-bao-cao-6-buoc';

export const metadata: Metadata = {
  title: 'Nộp báo cáo',
};

export default function ReportingStepPage({
  params,
}: {
  params: Promise<{ step: string }>;
}) {
  return (
    <Suspense
      fallback={
        <ModulePlaceholder
          description="Đang tải biểu mẫu báo cáo."
          sectionLabel="Báo cáo"
          title="Nộp báo cáo"
        />
      }
    >
      {params.then(({ step }) => {
        const reportingStep = REPORTING_STEPS.find(
          (candidate) => candidate.routeSegment === step,
        );

        if (!reportingStep) {
          notFound();
        }

        if (reportingStep.key === 'general-production') {
          return <Step1GeneralProduction />;
        }

        if (reportingStep.key === 'environment-eco-industrial') {
          return <Step2EnvEcoIndustrial />;
        }

        if (reportingStep.key === 'wastewater-reuse') {
          return <Step3WastewaterReuse />;
        }

        if (reportingStep.key === 'solid-waste') {
          return <Step4SolidWaste />;
        }

        if (reportingStep.key === 'byproduct-exchange') {
          return <Step5ByproductExchange />;
        }

        if (reportingStep.key === 'emissions') {
          return <Step6Emissions />;
        }

        return (
          <ModulePlaceholder
            description="Bước báo cáo sẽ được hoàn thiện theo schema nghiệp vụ."
            sectionLabel="Báo cáo"
            title="Nộp báo cáo"
          />
        );
      })}
    </Suspense>
  );
}
