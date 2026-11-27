'use client';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { useReportReview } from './ReportReviewContext';
import { ReviewStep1GeneralProduction } from './ReviewStep1GeneralProduction';
import { ReviewStep2EnvironmentEcoIndustrial } from './ReviewStep2EnvironmentEcoIndustrial';
import { ReviewStep3WastewaterReuse } from './ReviewStep3WastewaterReuse';
import { ReviewStep4SolidWaste } from './ReviewStep4SolidWaste';
import { ReviewStep5ByproductExchange } from './ReviewStep5ByproductExchange';
import { ReviewStep6Emissions } from './ReviewStep6Emissions';
import { ReviewStep6EmissionsPreview } from './ReviewStep6EmissionsPreview';

/** Renders one review step from the detail the layout already loaded. */
export function ReviewStepContent({ stepKey }: { stepKey: ReportStepKey }) {
  const { steps } = useReportReview();

  switch (stepKey) {
    case 'general-production':
      return (
        <ReviewStep1GeneralProduction data={steps['general-production']} />
      );
    case 'environment-eco-industrial':
      return (
        <ReviewStep2EnvironmentEcoIndustrial
          data={steps['environment-eco-industrial']}
        />
      );
    case 'wastewater-reuse':
      return <ReviewStep3WastewaterReuse data={steps['wastewater-reuse']} />;
    case 'solid-waste':
      return <ReviewStep4SolidWaste data={steps['solid-waste']} />;
    case 'byproduct-exchange':
      return (
        <ReviewStep5ByproductExchange data={steps['byproduct-exchange']} />
      );
    case 'emissions':
      // TEMPORARY: state preview panel for development only.
      return process.env.NODE_ENV === 'production' ? (
        <ReviewStep6Emissions data={steps.emissions} />
      ) : (
        <ReviewStep6EmissionsPreview data={steps.emissions} />
      );
  }
}
