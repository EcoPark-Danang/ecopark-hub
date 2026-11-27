import type { EnvironmentEcoIndustrialSection } from '@ecopark-hub/api-contract';

import type { ReviewStep2EnvironmentEcoIndustrialData } from '../../types';
import { answer, text } from './values';

/** Step 2 review data; radio codes become yes/no answers. */
export function toReviewStep2(
  s: Partial<EnvironmentEcoIndustrialSection>,
): ReviewStep2EnvironmentEcoIndustrialData {
  return {
    legal: {
      hasEia: answer(s.environmentalDocument, 'da_co'),
      hasEnvPermit: answer(s.environmentalPermit, 'da_cap'),
    },
    certifications: {
      hasIso14001: answer(s.iso14001, 'da_chung_nhan'),
      hasCleanProduction: answer(s.cleanProduction, 'da_trien_khai'),
    },
    monitoring: {
      isPeriodic: answer(s.regularMonitoring, 'co'),
      frequency: s.monitoringFrequency ?? null,
      customMonths: s.monitoringCustomMonths ?? null,
      parameters: text(s.monitoringParameters),
      connectedToZone: answer(s.automaticConnection, 'co'),
    },
    ecoAwareness: {
      knowsEcoIndustrialPark: answer(s.eipKnowledge, 'well_known'),
      leadershipInterest: s.leadershipInterest ?? null,
    },
    readiness: {
      willingToJoin: answer(s.readinessJoin, 'yes'),
      reasonNotWilling: text(s.readinessReason),
      supportNeeds: s.supportNeeds ?? [],
    },
  };
}
