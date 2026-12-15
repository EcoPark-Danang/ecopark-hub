import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { BusinessInformationData } from '../types';
import { BusinessInformationTabs } from './BusinessInformationTabs';

function makeBusinessInformationData(
  overrides: Partial<BusinessInformationData> = {},
): BusinessInformationData {
  return {
    business: {
      id: 10,
      name: 'Công ty TNHH Sản xuất Xanh Đà Nẵng',
      taxCode: '0401234567',
      email: 'contact@xanhdanang.vn',
      phone: '0905123456',
      address: 'Đường số 3, KCN Hòa Khánh, Đà Nẵng',
      operatingStatus: 'active',
      isFdi: true,
      reportCycleTypeId: 1,
      reportCycleLockedYear: 2026,
      zone: { id: 1, name: 'KCN Hòa Khánh' },
      reportCycleType: { id: 1, name: 'Hàng năm' },
      reportCycleTypes: [{ id: 1, name: 'Hàng năm' }],
      onboardedAt: new Date('2026-10-01T00:00:00.000Z'),
    },
    account: {
      fullName: 'Công ty Xanh Portal',
      email: 'portal@xanhdanang.vn',
      phone: '0905999888',
      status: 'active',
    },
    sourceReport: {
      id: 12,
      periodName: 'Kỳ báo cáo năm 2026',
      status: 'approved',
      submittedAt: '2026-11-15T09:00:00.000Z',
      submissionNumber: 1,
      createdByName: 'Trần Thị Mai',
    },
    generalProduction: {
      businessName: 'Công ty TNHH Sản xuất Xanh Đà Nẵng',
      taxCode: '0401234567',
      industrialPark: 'KCN Hòa Khánh',
      address: 'Đường số 3, KCN Hòa Khánh, Đà Nẵng',
      contactName: 'Trần Thị Mai',
      titleDepartment: 'Trưởng phòng An toàn - Môi trường',
      phone: '0912345678',
      productionField: 'Sản xuất linh kiện điện tử',
      totalEmployees: 240,
      officialEmployees: 210,
      seasonalEmployees: 20,
      otherEmployees: 10,
      materials: 'Nhựa kỹ thuật ABS, đồng lá',
      capacityQuantity: 50000,
      capacityUnit: 'linh kiện/tháng',
      cleanWaterSource: 'Thủy cục KCN Hòa Khánh',
      cleanWaterMonthly: 620,
      gridElectricityMonthly: 125000,
      renewableElectricityMonthly: 18000,
      boilerCapacity: 3,
      coalType: '',
      coalMonthly: null,
      biomassMonthly: 12,
      lpgMonthly: 350,
      dieselMonthly: 800,
      otherFuelName: '',
      otherFuelMonthly: null,
      otherFuelUnit: '',
      electricityCostMonthly: 240000000,
      fuelCostMonthly: 55000000,
      recycledRevenueMonthly: 15000000,
      environmentalDamageCost: '',
    },
    environmentCompliance: {
      environmentalDocument: 'da_co',
      environmentalPermit: 'da_cap',
      iso14001: 'da_chung_nhan',
      cleanProduction: 'da_trien_khai',
      regularMonitoring: 'co',
      monitoringFrequency: '3m',
      monitoringCustomMonths: null,
      monitoringParameters: 'COD, BOD5, TSS',
      automaticConnection: 'co',
      eipKnowledge: 'well_known',
      leadershipInterest: 'high',
      readinessJoin: 'yes',
      readinessReason: '',
      supportNeeds: ['technology'],
    },
    reporter: {
      contactName: 'Trần Thị Mai',
      titleDepartment: 'Trưởng phòng An toàn - Môi trường',
      phone: '0912345678',
    },
    wastewater: {
      wastewaterFlow: 145,
      processRows: [{ stage: 'Rửa linh kiện', percentage: 70 }],
      treatmentCapacity: 200,
      treatmentSystems: [
        { name: 'Trạm XLNT Hóa lý - Sinh học', capacity: 200 },
      ],
      pollutants: [
        {
          parameter: 'COD',
          unit: 'mg/L',
          influent: 420,
          effluent: 65,
          standard: 'QCVN 40:2011/BTNMT',
        },
      ],
      operatingCost: '18.000.000 VND/tháng',
      dischargeMode: 'direct_treatment_plant',
      reuseDemand: 'yes',
      reuseVolume: 40,
      reusePurposes: ['landscaping'],
      reusePurposeOther: '',
      qualityStandard: 'industry_standard',
      pollutantQuality: '',
      industryQuality: 'QCVN 40',
      specialQuality: '',
      maxReuseCost: 5000,
      pilotReadiness: 'ready_now',
      obstacles: [],
      obstaclesOther: '',
    },
    solidWaste: {
      ordinaryWaste: 4.5,
      hazardousWaste: 0.8,
      byproductWaste: 1.2,
      ordinaryGroups: {
        organic: { rows: [] },
        recyclable: {
          rows: [
            {
              category: 'Bao bì carton',
              amount: 1200,
              handling: 'Chuyển đơn vị tái chế',
            },
          ],
        },
        productionScrap: { rows: [] },
        other: { rows: [] },
      },
      hazardousRows: [
        {
          category: 'Giẻ lau nhiễm dầu',
          amount: 150,
          handling: 'Thu gom bởi đơn vị có phép',
        },
      ],
      storageArea: 65,
      equipment: [],
      ordinaryContract: 'signed',
      ordinaryCollector: 'Công ty Môi trường Đô thị Đà Nẵng',
      ordinaryFrequency: '3 lần/tuần',
      hazardousContract: 'signed',
      hazardousCollector: 'Công ty CP Xử lý CTNH Miền Trung',
      hazardousFrequency: '1 lần/tháng',
    },
    emissions: {
      hasEmission: 'yes',
      emissionSources: ['boiler', 'coating'],
      otherSource: '',
      totalFlow: 8500,
      pollutants: [{ parameter: 'Bụi tổng', concentration: 35 }],
      treatmentStatus: 'has_system',
      treatmentTechnology: 'Tháp hấp thụ kết hợp lọc bụi túi vải',
      treatmentEfficiency: 92,
      treatmentCost: 12,
      ghgStatus: 'done',
      ghgTotal: 420,
      solutions: ['energy_saving'],
      otherSolution: '',
      reductionPotential: 15,
    },
    ...overrides,
  };
}

describe('BusinessInformationTabs', () => {
  it('renders all 4 streamlined tabs and links to edit, history, and monitoring pages', async () => {
    const user = userEvent.setup();
    render(<BusinessInformationTabs data={makeBusinessInformationData()} />);

    expect(
      screen.getByRole('heading', { name: 'Thông tin doanh nghiệp' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Cập nhật thông tin/ }),
    ).toHaveAttribute('href', '/doanh-nghiep/thong-tin/chinh-sua');

    // Tab 1: Thông tin chung is active by default (without redundant report counts)
    expect(screen.getByText('contact@xanhdanang.vn')).toBeInTheDocument();
    expect(
      screen.getByText('Hồ sơ tuân thủ môi trường & KCN sinh thái'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Tổng số báo cáo')).not.toBeInTheDocument();

    // Switch to Tab 2: Sản xuất
    await user.click(screen.getByRole('tab', { name: 'Sản xuất' }));
    expect(screen.getByText('Sản xuất linh kiện điện tử')).toBeInTheDocument();
    expect(screen.getByText('Thủy cục KCN Hòa Khánh')).toBeInTheDocument();

    // Switch to Tab 3: Người nộp báo cáo (compact latest submission + link to history, no duplicated 5-row table)
    await user.click(screen.getByRole('tab', { name: 'Người nộp báo cáo' }));
    expect(
      screen.getByText('Trưởng phòng An toàn - Môi trường'),
    ).toBeInTheDocument();
    expect(screen.getByText('portal@xanhdanang.vn')).toBeInTheDocument();
    expect(
      screen.getByText(/Lần nộp gần nhất: Kỳ báo cáo năm 2026/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Xem lịch sử báo cáo/ }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/lich-su');
    expect(
      screen.queryByText('Lịch sử thực hiện & nộp báo cáo gần đây'),
    ).not.toBeInTheDocument();

    // Switch to Tab 4: Nguồn thải (sources & infrastructure + parameter tags linking to monitoring, no pollutant concentration tables)
    await user.click(screen.getByRole('tab', { name: 'Nguồn thải' }));
    expect(screen.getByText('1. Nguồn thải nước thải')).toBeInTheDocument();
    expect(screen.getByText('Bao bì carton')).toBeInTheDocument();
    expect(screen.getByText('Giẻ lau nhiễm dầu')).toBeInTheDocument();
    expect(
      screen.getByText('Tháp hấp thụ kết hợp lọc bụi túi vải'),
    ).toBeInTheDocument();
    expect(screen.getByText('COD')).toBeInTheDocument();
    expect(screen.getByText('Bụi tổng')).toBeInTheDocument();
    expect(
      screen.queryByText('Nồng độ thực tế (mg/Nm³)'),
    ).not.toBeInTheDocument();
    const monitoringLinks = screen.getAllByRole('link', {
      name: /Xem kết quả quan trắc/,
    });
    expect(monitoringLinks).toHaveLength(2);
    for (const link of monitoringLinks) {
      expect(link).toHaveAttribute('href', '/doanh-nghiep/quan-trac');
    }
  });

  it('keeps onboarding confirmation alert linking to xac-nhan-thong-tin when not onboarded', () => {
    const baseData = makeBusinessInformationData();
    render(
      <BusinessInformationTabs
        data={{
          ...baseData,
          business: { ...baseData.business, onboardedAt: null },
        }}
      />,
    );

    expect(
      screen.getByRole('link', { name: /Cập nhật thông tin/ }),
    ).toHaveAttribute('href', '/doanh-nghiep/thong-tin/chinh-sua');
    expect(screen.getByRole('link', { name: 'Xác nhận ngay' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/xac-nhan-thong-tin',
    );
  });

  it('shows empty states when no report has been submitted yet', async () => {
    const user = userEvent.setup();
    const emptyData = makeBusinessInformationData({
      sourceReport: null,
      generalProduction: null,
      environmentCompliance: null,
      reporter: null,
      wastewater: null,
      solidWaste: null,
      emissions: null,
    });

    render(<BusinessInformationTabs data={emptyData} initialTab="san-xuat" />);

    expect(screen.getByText('Chưa có dữ liệu sản xuất')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Người nộp báo cáo' }));
    expect(
      screen.getByText('Chưa có thông tin người nộp báo cáo'),
    ).toBeInTheDocument();
    expect(screen.getByText('portal@xanhdanang.vn')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Nguồn thải' }));
    expect(screen.getByText('Chưa có dữ liệu nguồn thải')).toBeInTheDocument();
  });
});
