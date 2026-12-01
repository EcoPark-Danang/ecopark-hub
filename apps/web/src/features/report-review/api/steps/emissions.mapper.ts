import type { EmissionsSection } from '@ecopark-hub/api-contract';

import type { ReviewStep6EmissionsData } from '../../types';
import { answer, text } from './values';

/** Step 6 review data from the `emissions` section. */
export function toReviewStep6(
  s: Partial<EmissionsSection>,
): ReviewStep6EmissionsData {
  return {
    emission: {
      hasEmission: answer(s.hasEmission, 'yes'),
      sources: s.emissionSources ?? [],
      sourceOther: text(s.otherSource),
      flowRateNm3PerHour: s.totalFlow ?? null,
    },
    pollutants: (s.pollutants ?? []).map((pollutant) => ({
      parameter: pollutant.parameter,
      concentration: pollutant.concentration,
    })),
    treatment: {
      hasSystem: answer(s.treatmentStatus, 'has_system'),
      technology: text(s.treatmentTechnology),
      efficiencyPercent: s.treatmentEfficiency ?? null,
      operatingCostMillionVndPerMonth: s.treatmentCost ?? null,
    },
    ghg: {
      hasCalculation: answer(s.ghgStatus, 'done'),
      totalTco2e: s.ghgTotal ?? null,
    },
    reduction: {
      measures: s.solutions ?? [],
      measureOther: text(s.otherSolution),
      potentialPercent: s.reductionPotential ?? null,
    },
  };
}
