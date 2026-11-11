import { describe, expect, it } from 'vitest';

import { ecoIndustrialReportSchema } from './report-step-eco-industrial';

describe('ecoIndustrialReportSchema', () => {
  it('accepts the supplied step four readiness values', () => {
    expect(
      ecoIndustrialReportSchema.safeParse({
        eipKnowledge: 'well_known',
        leadershipInterest: 'high',
        readinessJoin: 'yes',
        readinessReason: '',
        supportNeeds: ['finance', 'technology'],
      }).success,
    ).toBe(true);
  });

  it('requires at least one support need when the company is ready', () => {
    expect(
      ecoIndustrialReportSchema.safeParse({
        eipKnowledge: 'well_known',
        leadershipInterest: 'high',
        readinessJoin: 'yes',
        readinessReason: '',
        supportNeeds: [],
      }).success,
    ).toBe(false);
  });
});
