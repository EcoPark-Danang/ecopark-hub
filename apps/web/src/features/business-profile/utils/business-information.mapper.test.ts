import { describe, expect, it } from 'vitest';

import type { ReportHistoryListItem } from '@ecopark-hub/api-contract';

import type { ReportDetail } from '@/features/business-portal/schemas/report-detail';

import type { BusinessPortal } from '../schemas';
import { parseBusinessInformationTab } from '../types';
import {
  buildBusinessInformationData,
  readCompletedSection,
  selectReferenceReport,
} from './business-information.mapper';

function makeHistoryItem(
  overrides: Partial<ReportHistoryListItem> & { id: number },
): ReportHistoryListItem {
  return {
    business: { id: 10, name: 'Công ty Xanh Đà Nẵng' },
    period: { id: 100 + overrides.id, name: `Kỳ báo cáo #${overrides.id}` },
    submissionNumber: 1,
    createdBy: { id: 7, fullName: 'Nguyễn Văn An' },
    submittedAt: '2026-11-15T09:00:00.000Z',
    status: 'draft',
    review: null,
    newCommentCount: 0,
    ...overrides,
  };
}

const sampleBusiness: BusinessPortal = {
  id: 10,
  name: 'Công ty TNHH Sản xuất Xanh Đà Nẵng',
  taxCode: '0401234567',
  email: 'contact@xanhdanang.vn',
  phone: '0905123456',
  address: 'Đường số 3, KCN Hòa Khánh, Đà Nẵng',
  operatingStatus: 'active',
  isFdi: false,
  reportCycleTypeId: 1,
  reportCycleLockedYear: 2026,
  zone: { id: 1, name: 'KCN Hòa Khánh' },
  reportCycleType: { id: 1, name: 'Hàng năm' },
  reportCycleTypes: [{ id: 1, name: 'Hàng năm' }],
  onboardedAt: new Date('2026-10-01T00:00:00.000Z'),
};

function makeReportDetail(overrides: Partial<ReportDetail> = {}): ReportDetail {
  return {
    id: 2,
    businessId: 10,
    periodId: 102,
    status: 'approved',
    version: 3,
    currentStep: null,
    completedSteps: ['general-production'],
    progress: {
      'general-production': {
        status: 'completed',
        completedAt: '2026-11-15T08:00:00.000Z',
        completedById: 7,
      },
      'environment-eco-industrial': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'wastewater-reuse': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'solid-waste': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      'byproduct-exchange': {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
      emissions: {
        status: 'draft',
        completedAt: null,
        completedById: null,
      },
    },
    sections: {
      'general-production': {
        businessName: sampleBusiness.name,
        taxCode: sampleBusiness.taxCode,
        industrialPark: sampleBusiness.zone.name,
        address: sampleBusiness.address,
        contactName: 'Trần Thị Mai',
        titleDepartment: 'Trưởng phòng Môi trường',
        phone: '0912345678',
        productionField: 'Gia công cơ khí chính xác',
        totalEmployees: 180,
        officialEmployees: 150,
        seasonalEmployees: 20,
        otherEmployees: 10,
        materials: 'Thép tấm 200 tấn/tháng',
        capacityQuantity: 15000,
        capacityUnit: 'sản phẩm/tháng',
        cleanWaterSource: 'Thủy cục KCN',
        cleanWaterMonthly: 450,
        gridElectricityMonthly: 85000,
        renewableElectricityMonthly: 12000,
        boilerCapacity: 2,
        coalType: '',
        coalMonthly: null,
        biomassMonthly: 15,
        lpgMonthly: 400,
        dieselMonthly: 1200,
        otherFuelName: '',
        otherFuelMonthly: null,
        otherFuelUnit: '',
        electricityCostMonthly: 180000000,
        fuelCostMonthly: 45000000,
        recycledRevenueMonthly: 12000000,
        environmentalDamageCost: '',
      },
      'environment-eco-industrial': { environmentalDocument: 'da_co' },
      'wastewater-reuse': null,
      'solid-waste': null,
      'byproduct-exchange': null,
      emissions: null,
    },
    ...overrides,
  };
}

describe('parseBusinessInformationTab', () => {
  it('accepts valid tab keys and falls back to thong-tin-chung', () => {
    expect(parseBusinessInformationTab('san-xuat')).toBe('san-xuat');
    expect(parseBusinessInformationTab(['nguon-thai', 'san-xuat'])).toBe(
      'nguon-thai',
    );
    expect(parseBusinessInformationTab('unknown-tab')).toBe('thong-tin-chung');
    expect(parseBusinessInformationTab(undefined)).toBe('thong-tin-chung');
  });
});

describe('selectReferenceReport', () => {
  it('returns null when there are no reports', () => {
    expect(selectReferenceReport([])).toBeNull();
  });

  it('prefers approved over newer draft or under_review reports', () => {
    const draft = makeHistoryItem({ id: 5, status: 'draft' });
    const underReview = makeHistoryItem({ id: 4, status: 'under_review' });
    const approved = makeHistoryItem({ id: 2, status: 'approved' });
    const olderApproved = makeHistoryItem({ id: 1, status: 'approved' });

    expect(
      selectReferenceReport([draft, underReview, approved, olderApproved]),
    ).toEqual(approved);
  });

  it('falls back to under_review, then rejected, then draft', () => {
    const draft = makeHistoryItem({ id: 3, status: 'draft' });
    const rejected = makeHistoryItem({ id: 2, status: 'rejected' });
    const underReview = makeHistoryItem({ id: 1, status: 'under_review' });

    expect(selectReferenceReport([draft, rejected, underReview])).toEqual(
      underReview,
    );
    expect(selectReferenceReport([draft, rejected])).toEqual(rejected);
    expect(selectReferenceReport([draft])).toEqual(draft);
  });
});

describe('readCompletedSection & buildBusinessInformationData', () => {
  it('ignores draft sections even when draft JSON exists', () => {
    const detail = makeReportDetail();

    expect(readCompletedSection(detail, 'general-production')).not.toBeNull();
    expect(
      readCompletedSection(detail, 'environment-eco-industrial'),
    ).toBeNull();
  });

  it('extracts reporter info and caps recent reports to 5 entries', () => {
    const items = Array.from({ length: 7 }, (_, index) =>
      makeHistoryItem({ id: index + 1, status: 'approved' }),
    );
    const referenceReport = items[0]!;
    const data = buildBusinessInformationData({
      business: sampleBusiness,
      account: {
        fullName: 'Tài khoản Xanh',
        email: 'portal@xanhdanang.vn',
        phone: '0905000111',
        status: 'active',
      },
      reportCounts: {
        all: 7,
        draft: 0,
        under_review: 0,
        approved: 7,
        rejected: 0,
        overdue: 0,
      },
      recentReports: items,
      referenceReport,
      reportDetail: makeReportDetail(),
    });

    expect(data.recentReports).toHaveLength(5);
    expect(data.reporter).toEqual({
      contactName: 'Trần Thị Mai',
      titleDepartment: 'Trưởng phòng Môi trường',
      phone: '0912345678',
    });
    expect(data.sourceReport?.periodName).toBe('Kỳ báo cáo #1');
  });
});
