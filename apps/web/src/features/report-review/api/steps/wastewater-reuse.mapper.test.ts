import { describe, expect, it } from 'vitest';

import { toReviewStep3 } from './wastewater-reuse.mapper';

describe('toReviewStep3', () => {
  it('maps tables and the single quality standard', () => {
    expect(
      toReviewStep3({
        wastewaterFlow: 280,
        dischargeMode: 'direct_treatment_plant',
        processRows: [{ stage: 'Làm mát', percentage: 45 }],
        treatmentSystems: [{ name: 'Hệ 1', capacity: 150 }],
        pollutants: [
          {
            parameter: 'pH',
            unit: '',
            influent: 9.2,
            effluent: 7.3,
            standard: '6-9',
          },
        ],
        qualityStandard: 'industry_standard',
        industryQuality: 'QCVN 40 Cột A',
        pollutantQuality: '',
        obstacles: ['other'],
        obstaclesOther: 'Mặt bằng',
      }),
    ).toMatchObject({
      wastewater: {
        flowM3PerDay: 280,
        connectionMode: 'direct_treatment_plant',
      },
      stageAllocations: [{ stageName: 'Làm mát', percentage: 45 }],
      treatment: { systems: [{ name: 'Hệ 1', capacityM3PerDay: 150 }] },
      pollutants: [
        { parameter: 'pH', unit: null, influent: 9.2, effluent: 7.3 },
      ],
      reuse: {
        qualityType: 'industry_standard',
        quality: {
          industryStandard: 'QCVN 40 Cột A',
          pollutantParameters: null,
        },
        barriers: ['other'],
        barrierOther: 'Mặt bằng',
      },
    });
  });
});
