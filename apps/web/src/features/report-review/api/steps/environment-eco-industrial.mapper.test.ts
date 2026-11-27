import { describe, expect, it } from 'vitest';

import { toReviewStep2 } from './environment-eco-industrial.mapper';

describe('toReviewStep2', () => {
  it('turns radio codes into answers and keeps the custom frequency', () => {
    expect(
      toReviewStep2({
        environmentalDocument: 'da_co',
        environmentalPermit: 'chua_co',
        iso14001: null,
        regularMonitoring: 'co',
        monitoringFrequency: 'other',
        monitoringCustomMonths: 2,
        monitoringParameters: '',
        automaticConnection: 'chua',
        eipKnowledge: 'well_known',
        readinessJoin: 'no',
        readinessReason: 'Thiếu vốn',
        supportNeeds: ['finance'],
      }),
    ).toMatchObject({
      legal: { hasEia: true, hasEnvPermit: false },
      certifications: { hasIso14001: null, hasCleanProduction: null },
      monitoring: {
        isPeriodic: true,
        frequency: 'other',
        customMonths: 2,
        parameters: null,
        connectedToZone: false,
      },
      ecoAwareness: { knowsEcoIndustrialPark: true },
      readiness: {
        willingToJoin: false,
        reasonNotWilling: 'Thiếu vốn',
        supportNeeds: ['finance'],
      },
    });
  });
});
