export type TrendDomainKey =
  'wastewater' | 'solid-waste' | 'energy' | 'emissions';

export type TrendRange = '3y' | '5y';

export type TrendSeriesPoint = {
  year: string;
  primary: number;
  secondary?: number;
  tertiary?: number;
};

export type TrendDomainConfig = {
  key: TrendDomainKey;
  label: string;
  title: string;
  description: string;
  unit: string;
  chartKind: 'area' | 'stacked-bar';
  series: readonly {
    key: 'primary' | 'secondary' | 'tertiary';
    label: string;
    color: string;
    dashed?: boolean;
  }[];
  data: readonly TrendSeriesPoint[];
  insight: string;
};

export type WasteBreakdownSlice = {
  key: 'ordinary' | 'hazardous' | 'byproduct';
  label: string;
  tons: number;
  color: string;
  note: string;
};

export type WastewaterParamComparison = {
  parameter: string;
  unit: string;
  inputValue: number;
  outputValue: number;
  limitValue: number;
  standardLabel: string;
};

export type ComplianceItem = {
  key: string;
  label: string;
  completed: boolean;
  detail: string;
};

export type RecentReportSummary = {
  id: string;
  period: string;
  submittedAt: string;
  status: 'approved' | 'under_review' | 'rejected';
  onTime: boolean;
};

export type BusinessOverviewMetrics = {
  deadlineLabel: string;
  daysRemaining: number;
  wastewaterFlowM3PerDay: number;
  wastewaterCapacityM3PerDay: number;
  wastewaterDeltaPercent: number;
  solidWasteTotalTons: number;
  hazardousWasteTons: number;
  solidWasteDeltaPercent: number;
  renewableEnergyMwh: number;
  totalElectricityMwh: number;
  renewableDeltaPercent: number;
  co2TonsPerYear: number;
  co2DeltaPercent: number;
  exchangedByproductTons: number;
  recyclingRevenueMillionVnd: number;
  trends: Record<TrendDomainKey, TrendDomainConfig>;
  wasteBreakdown: readonly WasteBreakdownSlice[];
  wastewaterParameters: readonly WastewaterParamComparison[];
  complianceItems: readonly ComplianceItem[];
  recentReports: readonly RecentReportSummary[];
};

export const SAMPLE_BUSINESS_OVERVIEW: BusinessOverviewMetrics = {
  deadlineLabel: '30/06/2026',
  daysRemaining: 18,
  wastewaterFlowM3PerDay: 360,
  wastewaterCapacityM3PerDay: 500,
  wastewaterDeltaPercent: -4.2,
  solidWasteTotalTons: 18.4,
  hazardousWasteTons: 2.1,
  solidWasteDeltaPercent: -6.1,
  renewableEnergyMwh: 46,
  totalElectricityMwh: 310,
  renewableDeltaPercent: 2.4,
  co2TonsPerYear: 1180,
  co2DeltaPercent: -5.6,
  exchangedByproductTons: 2.6,
  recyclingRevenueMillionVnd: 42,
  trends: {
    wastewater: {
      key: 'wastewater',
      label: 'Nước thải',
      title: 'Lưu lượng nước thải & nước tái sử dụng theo năm',
      description:
        'So sánh lưu lượng xả thải thực tế với công suất thiết kế hệ thống XLNT và lượng nước tuần hoàn.',
      unit: 'm³/ngày',
      chartKind: 'area',
      series: [
        {
          key: 'primary',
          label: 'Lưu lượng nước thải',
          color: 'var(--primary)',
        },
        {
          key: 'secondary',
          label: 'Nước tái sử dụng',
          color: 'var(--chart-2)',
        },
        {
          key: 'tertiary',
          label: 'Công suất XLNT',
          color: 'var(--chart-5)',
          dashed: true,
        },
      ],
      data: [
        { year: '2022', primary: 425, secondary: 28, tertiary: 500 },
        { year: '2023', primary: 410, secondary: 42, tertiary: 500 },
        { year: '2024', primary: 392, secondary: 64, tertiary: 500 },
        { year: '2025', primary: 376, secondary: 82, tertiary: 500 },
        { year: '2026', primary: 360, secondary: 96, tertiary: 500 },
      ],
      insight:
        'Lưu lượng xả thải giảm liên tục 15,3% từ 2022 đến 2026 nhờ tăng tỷ lệ tuần hoàn nước làm mát.',
    },
    'solid-waste': {
      key: 'solid-waste',
      label: 'Chất thải rắn',
      title: 'Cơ cấu chất thải rắn phát sinh qua các năm',
      description:
        'Theo dõi tổng khối lượng chất thải thông thường, nguy hại và phụ phẩm có thể trao đổi.',
      unit: 'tấn/kỳ',
      chartKind: 'stacked-bar',
      series: [
        {
          key: 'primary',
          label: 'CTR thông thường',
          color: 'var(--primary)',
        },
        {
          key: 'secondary',
          label: 'Phụ phẩm & tái chế',
          color: 'var(--chart-2)',
        },
        {
          key: 'tertiary',
          label: 'Chất thải nguy hại (CTNH)',
          color: 'var(--chart-1)',
        },
      ],
      data: [
        { year: '2022', primary: 16.2, secondary: 3.1, tertiary: 3.4 },
        { year: '2023', primary: 15.1, secondary: 3.8, tertiary: 3.0 },
        { year: '2024', primary: 13.8, secondary: 4.2, tertiary: 2.7 },
        { year: '2025', primary: 12.6, secondary: 4.6, tertiary: 2.4 },
        { year: '2026', primary: 11.4, secondary: 4.9, tertiary: 2.1 },
      ],
      insight:
        'Tỷ trọng phụ phẩm đưa vào tái chế tăng từ 13,7% (2022) lên 26,6% (2026); CTNH giảm 38%.',
    },
    energy: {
      key: 'energy',
      label: 'Năng lượng',
      title: 'Điện lưới & năng lượng tái tạo bình quân tháng',
      description:
        'Hiệu quả chuyển dịch sang điện mặt trời áp mái so với tổng điện năng tiêu thụ hàng tháng.',
      unit: 'MWh/tháng',
      chartKind: 'area',
      series: [
        {
          key: 'primary',
          label: 'Điện lưới tiêu thụ',
          color: 'var(--chart-3)',
        },
        {
          key: 'secondary',
          label: 'Điện tái tạo',
          color: 'var(--chart-2)',
        },
      ],
      data: [
        { year: '2022', primary: 318, secondary: 12 },
        { year: '2023', primary: 304, secondary: 21 },
        { year: '2024', primary: 291, secondary: 30 },
        { year: '2025', primary: 278, secondary: 39 },
        { year: '2026', primary: 264, secondary: 46 },
      ],
      insight:
        'Điện tái tạo đã đáp ứng 14,8% tổng nhu cầu điện tháng, tiết kiệm ước tính ~98 triệu đ/tháng.',
    },
    emissions: {
      key: 'emissions',
      label: 'Khí thải',
      title: 'Phát thải khí nhà kính ước tính (tCO₂e/năm)',
      description:
        'Xu hướng tổng lượng phát thải CO₂ tương đương theo kết quả kiểm kê hàng năm.',
      unit: 'tCO₂e/năm',
      chartKind: 'area',
      series: [
        {
          key: 'primary',
          label: 'Tổng phát thải CO₂e',
          color: 'var(--chart-1)',
        },
      ],
      data: [
        { year: '2022', primary: 1490 },
        { year: '2023', primary: 1410 },
        { year: '2024', primary: 1320 },
        { year: '2025', primary: 1250 },
        { year: '2026', primary: 1180 },
      ],
      insight:
        'Phát thải giảm 20,8% so với năm gốc 2022 sau khi cải tạo lò hơi sinh khối và tối ưu chiếu sáng.',
    },
  },
  wasteBreakdown: [
    {
      key: 'ordinary',
      label: 'CTR thông thường',
      tons: 11.4,
      color: 'var(--primary)',
      note: 'Thu gom 3 lần/tuần · Đã ký hợp đồng xử lý',
    },
    {
      key: 'byproduct',
      label: 'Phụ phẩm & tái chế',
      tons: 4.9,
      color: 'var(--chart-2)',
      note: 'Đã trao đổi 2,6 tấn qua mạng lưới KCN',
    },
    {
      key: 'hazardous',
      label: 'Chất thải nguy hại (CTNH)',
      tons: 2.1,
      color: 'var(--chart-1)',
      note: 'Lưu giữ tại kho chuẩn 45 m² · Đã ký hợp đồng',
    },
  ],
  wastewaterParameters: [
    {
      parameter: 'COD',
      unit: 'mg/L',
      inputValue: 480,
      outputValue: 68,
      limitValue: 150,
      standardLabel: 'QCVN 40 (Cột B)',
    },
    {
      parameter: 'BOD₅',
      unit: 'mg/L',
      inputValue: 260,
      outputValue: 34,
      limitValue: 50,
      standardLabel: 'QCVN 40 (Cột B)',
    },
    {
      parameter: 'TSS',
      unit: 'mg/L',
      inputValue: 210,
      outputValue: 38,
      limitValue: 100,
      standardLabel: 'QCVN 40 (Cột B)',
    },
    {
      parameter: 'Tổng N',
      unit: 'mg/L',
      inputValue: 52,
      outputValue: 22,
      limitValue: 40,
      standardLabel: 'QCVN 40 (Cột B)',
    },
  ],
  complianceItems: [
    {
      key: 'eia',
      label: 'Báo cáo ĐTM / Kế hoạch BVMT',
      completed: true,
      detail: 'Đã phê duyệt',
    },
    {
      key: 'env-permit',
      label: 'Giấy phép môi trường',
      completed: true,
      detail: 'Còn hiệu lực',
    },
    {
      key: 'iso-14001',
      label: 'Chứng nhận ISO 14001',
      completed: true,
      detail: 'Đã chứng nhận',
    },
    {
      key: 'cp-recp',
      label: 'Sản xuất sạch hơn (CP/RECP)',
      completed: true,
      detail: 'Đang triển khai',
    },
    {
      key: 'periodic-monitoring',
      label: 'Quan trắc môi trường định kỳ',
      completed: true,
      detail: 'Chu kỳ 3 tháng/lần',
    },
    {
      key: 'auto-connection',
      label: 'Kết nối quan trắc tự động KCN',
      completed: false,
      detail: 'Chưa kết nối',
    },
  ],
  recentReports: [
    {
      id: 'rep-2026-q1',
      period: 'Quý I/2026',
      submittedAt: '12/04/2026',
      status: 'approved',
      onTime: true,
    },
    {
      id: 'rep-2025-q4',
      period: 'Quý IV/2025',
      submittedAt: '10/01/2026',
      status: 'approved',
      onTime: true,
    },
    {
      id: 'rep-2025-q3',
      period: 'Quý III/2025',
      submittedAt: '14/10/2025',
      status: 'approved',
      onTime: true,
    },
    {
      id: 'rep-2025-q2',
      period: 'Quý II/2025',
      submittedAt: '19/07/2025',
      status: 'approved',
      onTime: false,
    },
  ],
};
