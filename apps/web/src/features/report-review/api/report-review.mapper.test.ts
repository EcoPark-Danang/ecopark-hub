import { describe, expect, it } from 'vitest';

import { REPORT_STEP_KEYS } from '@ecopark-hub/api-contract';

import { toReportReviewDetail } from './report-review.mapper';
import type { ReportReviewResponse } from './report-review.schema';

const COMPLETED_AT = '2026-11-08T09:40:00.000Z';

function response(
  overrides: Partial<ReportReviewResponse> = {},
): ReportReviewResponse {
  const progress = Object.fromEntries(
    REPORT_STEP_KEYS.map((key) => [
      key,
      { status: 'completed', completedAt: COMPLETED_AT },
    ]),
  ) as ReportReviewResponse['progress'];
  const sections = Object.fromEntries(
    REPORT_STEP_KEYS.map((key) => [key, null]),
  ) as ReportReviewResponse['sections'];

  return {
    id: 148,
    status: 'under_review',
    version: 3,
    progress,
    businessSnapshot: {
      name: 'Công ty Thép',
      taxCode: '0400123456',
      address: null,
    },
    periodSnapshot: { name: 'Đợt Q4/2026' },
    sections,
    submittedAt: COMPLETED_AT,
    reviewNote: null,
    ...overrides,
  };
}

describe('toReportReviewDetail', () => {
  it('maps the header from snapshots, progress and step 1', () => {
    const base = response();
    const detail = toReportReviewDetail({
      ...base,
      sections: {
        ...base.sections,
        'general-production': {
          businessName: 'Công ty Thép Dana-Ý',
          taxCode: '0400123456',
          industrialPark: 'KCN Hòa Khánh',
          address: '',
          contactName: 'Nguyễn Văn An',
          titleDepartment: 'HSE',
          phone: '',
          electricityCostMonthly: 7450000,
          recycledRevenueMonthly: 1500000,
          renewableElectricityMonthly: 12000,
        },
      },
      reviewNote:
        '[TT chung & Sản xuất]\n- Bổ sung hoá đơn\n\n---\nGhi chú chung',
    });

    expect(detail).toMatchObject({
      id: 148,
      statusLabel: 'Chờ thẩm định',
      periodLabel: 'Đợt Q4/2026',
      businessName: 'Công ty Thép Dana-Ý',
      zoneLabel: 'KCN Hòa Khánh',
      submitterLabel: 'Nguyễn Văn An · HSE',
      stepUpdatedAt: { emissions: COMPLETED_AT },
      reviewComment: 'Ghi chú chung',
      stepNotes: {
        'general-production': [
          expect.objectContaining({ content: 'Bổ sung hoá đơn' }),
        ],
      },
    });
    expect(detail.steps['general-production']).toMatchObject({
      business: { address: null },
      reporter: { name: 'Nguyễn Văn An', title: 'HSE', phone: null },
      resources: { renewableElectricityKwhPerMonth: 12000 },
      costs: {
        electricityVndPerMonth: 7450000,
        byproductRevenueVndPerMonth: 1500000,
      },
    });
  });

  it('ignores the raw draft of a step that is not completed', () => {
    const base = response();
    const detail = toReportReviewDetail({
      ...base,
      progress: {
        ...base.progress,
        emissions: { status: 'draft', completedAt: null },
      },
      sections: {
        ...base.sections,
        emissions: { hasEmission: 'yes', pollutants: 'not-a-list' },
      },
    });

    expect(detail.steps.emissions.emission.hasEmission).toBeNull();
    expect(detail.steps.emissions.pollutants).toEqual([]);
    expect(detail.stepUpdatedAt.emissions).toBeUndefined();
  });
});
