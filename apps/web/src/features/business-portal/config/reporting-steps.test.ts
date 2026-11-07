import { describe, expect, it } from 'vitest';

import { REPORTING_STEPS, getReportingProgress } from './reporting-steps';

describe('reporting steps', () => {
  it('keeps nine ordered, route-addressable steps', () => {
    expect(REPORTING_STEPS).toHaveLength(9);
    expect(REPORTING_STEPS[0]).toMatchObject({
      key: 'general',
      routeSegment: 'thong-tin-chung',
    });
    expect(new Set(REPORTING_STEPS.map((step) => step.routeSegment)).size).toBe(
      9,
    );
  });

  it('calculates resumable progress from completed steps', () => {
    expect(getReportingProgress('energy', ['general', 'materials'])).toEqual({
      currentStep: 'energy',
      completedSteps: ['general', 'materials'],
      percent: 22,
    });
  });
});
