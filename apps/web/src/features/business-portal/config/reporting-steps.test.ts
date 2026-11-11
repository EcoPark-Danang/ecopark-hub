import { describe, expect, it } from 'vitest';

import { environmentalReportSchema } from '../schemas/report-step-environmental';
import { generalReportSchema } from '../schemas/report-step-general';
import { productionEnergyReportSchema } from '../schemas/report-step-production-energy';
import { REPORTING_STEPS, getReportingProgress } from './reporting-steps';

describe('reporting steps', () => {
  it('keeps nine ordered, route-addressable steps', () => {
    expect(REPORTING_STEPS).toHaveLength(9);
    expect(REPORTING_STEPS[0]).toMatchObject({
      key: 'general',
      routeSegment: '1',
    });
    expect(REPORTING_STEPS.map((step) => step.routeSegment)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ]);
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

  it('uses the supplied nine-step Vietnamese progress labels', () => {
    expect(REPORTING_STEPS.map((step) => step.displayLabel)).toEqual([
      'Thông tin chung DN',
      'Thông tin sản xuất',
      'Quản lý MT',
      'Mô hình KCN sinh thái',
      'Quản lý nước thải',
      'Tái sử dụng nước thải',
      'Quản lý CTR',
      'Trao đổi phụ phẩm',
      'Quản lý khí thải',
    ]);
  });

  it('requires the identity and contact fields in step one', () => {
    expect(generalReportSchema.safeParse({}).success).toBe(false);
  });

  it('rejects negative numeric production values', () => {
    expect(
      productionEnergyReportSchema.safeParse({
        productionField: 'Cơ khí',
        totalEmployees: -1,
        officialEmployees: 1,
        materials: 'Thép',
        capacity: '10 tấn/ngày',
        cleanWaterSource: 'Thủy cục KCN',
        cleanWaterMonthly: 1,
        gridElectricityMonthly: 1,
        electricityCostMonthly: 1,
      }).success,
    ).toBe(false);
  });

  it('requires environmental status fields in step three', () => {
    expect(environmentalReportSchema.safeParse({}).success).toBe(false);
  });
});
