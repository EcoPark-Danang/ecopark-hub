import { Suspense } from 'react';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import {
  REPORTING_STEPS,
  ReportByproductExchangeStep,
  ReportEcoIndustrialStep,
  ReportEmissionsStep,
  ReportEnvironmentalStep,
  ReportGeneralStep,
  ReportProductionEnergyStep,
  ReportSolidWasteStep,
  ReportWastewaterStep,
  ReportWaterReuseStep,
} from '@/features/business-portal';
import { ModulePlaceholder } from '@/features/navigation';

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

        if (reportingStep.key === 'general') {
          return <ReportGeneralStep />;
        }

        if (reportingStep.key === 'materials') {
          return <ReportProductionEnergyStep />;
        }

        if (reportingStep.key === 'energy') {
          return <ReportEnvironmentalStep />;
        }

        if (reportingStep.key === 'water') {
          return <ReportEcoIndustrialStep />;
        }

        if (reportingStep.key === 'wastewater') {
          return <ReportWastewaterStep />;
        }

        if (reportingStep.key === 'emissions') {
          return <ReportWaterReuseStep />;
        }

        if (reportingStep.key === 'waste') {
          return <ReportSolidWasteStep />;
        }

        if (reportingStep.key === 'compliance') {
          return <ReportByproductExchangeStep />;
        }

        if (reportingStep.key === 'review') {
          return <ReportEmissionsStep />;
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
