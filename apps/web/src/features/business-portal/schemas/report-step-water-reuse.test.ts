import { describe, expect, it } from 'vitest';

import { waterReuseReportSchema } from './report-step-water-reuse';

describe('waterReuseReportSchema', () => {
  it('accepts reuse purpose, quality, price, and readiness data', () => {
    expect(
      waterReuseReportSchema.safeParse({
        reuseVolume: 150,
        reusePurposes: ['floor_cleaning', 'landscaping'],
        reusePurposeOther: '',
        qualityStandards: ['pollutant_parameters'],
        pollutantQuality: 'TSS ≤ 10 mg/L',
        industryQuality: '',
        specialQuality: '',
        maxReuseCost: 7500,
        pilotReadiness: 'support_needed',
        obstacles: [],
        symbiosisEnabled: true,
      }).success,
    ).toBe(true);
  });
});
