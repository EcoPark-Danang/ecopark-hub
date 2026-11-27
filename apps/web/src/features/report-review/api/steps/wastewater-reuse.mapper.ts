import type { WastewaterReuseSection } from '@ecopark-hub/api-contract';

import type { ReviewStep3WastewaterReuseData } from '../../types';
import { text } from './values';

/** Step 3 review data from the `wastewater-reuse` section. */
export function toReviewStep3(
  s: Partial<WastewaterReuseSection>,
): ReviewStep3WastewaterReuseData {
  return {
    wastewater: {
      flowM3PerDay: s.wastewaterFlow ?? null,
      operatingCost: text(s.operatingCost),
      connectionMode: s.dischargeMode ?? null,
    },
    stageAllocations: (s.processRows ?? []).map((row) => ({
      stageName: row.stage,
      percentage: row.percentage,
    })),
    treatment: {
      totalCapacityM3PerDay: s.treatmentCapacity ?? null,
      systems: (s.treatmentSystems ?? []).map((system) => ({
        name: system.name,
        capacityM3PerDay: system.capacity,
      })),
    },
    pollutants: (s.pollutants ?? []).map((pollutant) => ({
      parameter: pollutant.parameter,
      unit: text(pollutant.unit),
      influent: pollutant.influent,
      effluent: pollutant.effluent,
    })),
    reuse: {
      desiredVolumeM3PerDay: s.reuseVolume ?? null,
      purposes: s.reusePurposes ?? [],
      purposeOther: text(s.reusePurposeOther),
      qualityType: s.qualityStandard ?? null,
      quality: {
        pollutantParameters: text(s.pollutantQuality),
        industryStandard: text(s.industryQuality),
        special: text(s.specialQuality),
      },
      maxCostVndPerM3: s.maxReuseCost ?? null,
      pilotReadiness: s.pilotReadiness ?? null,
      barriers: s.obstacles ?? [],
      barrierOther: text(s.obstaclesOther),
    },
  };
}
