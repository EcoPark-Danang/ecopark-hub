import { describe, expect, it } from 'vitest';

import { wastewaterReportSchema } from './report-step-wastewater';

describe('wastewaterReportSchema', () => {
  it('accepts wastewater flow, treatment, pollutant, and discharge data', () => {
    expect(
      wastewaterReportSchema.safeParse({
        wastewaterFlow: 280,
        dischargePermit: '89/GPMT-BQLKCNC',
        processRows: [
          { stage: 'Làm mát', percentage: 45, characteristic: 'Nhiệt độ cao' },
        ],
        treatmentCapacity: 400,
        treatmentSystems: [
          { name: 'Hệ 1', capacity: 150, technology: 'Bể tách mỡ' },
        ],
        pollutants: [
          {
            parameter: 'TSS',
            unit: 'mg/L',
            influent: '285',
            effluent: '32.5',
            standard: 'Cột B',
          },
        ],
        operatingCost: 12800,
        dischargeMode: 'direct_treatment_plant',
      }).success,
    ).toBe(true);
  });
});
