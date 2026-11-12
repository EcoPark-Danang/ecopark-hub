import { describe, expect, it } from 'vitest';

import { REPORTING_STEPS, getReportingProgress } from './reporting-steps';

describe('reporting steps', () => {
  it('keeps six ordered, route-addressable steps', () => {
    expect(REPORTING_STEPS.map((step) => step.routeSegment)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
    ]);
    expect(REPORTING_STEPS[0]).toMatchObject({
      key: 'general-production',
      routeSegment: '1',
    });
  });

  it('calculates resumable progress from completed steps', () => {
    expect(
      getReportingProgress('wastewater-reuse', [
        'general-production',
        'environment-eco-industrial',
      ]),
    ).toEqual({
      currentStep: 'wastewater-reuse',
      completedSteps: ['general-production', 'environment-eco-industrial'],
      percent: 33,
    });
  });

  it('uses the six-step Vietnamese progress labels', () => {
    expect(REPORTING_STEPS.map((step) => step.displayLabel)).toEqual([
      'Thông tin Doanh nghiệp',
      'Quản lý MT & Mô hình KCN sinh thái',
      'Quản lý nước thải',
      'Quản lý Chất thải rắn',
      'Trao đổi phụ phẩm',
      'Quản lý khí thải',
    ]);
  });
});
