export const REPORTING_STEPS = [
  {
    key: 'general-production',
    label: 'Thông tin chung & sản xuất',
    displayLabel: 'Thông tin chung DN & Thông tin sản xuất',
    routeSegment: '1',
  },
  {
    key: 'environment-eco-industrial',
    label: 'Quản lý MT & KCN sinh thái',
    displayLabel: 'Quản lý MT & Mô hình KCN sinh thái',
    routeSegment: '2',
  },
  {
    key: 'wastewater-reuse',
    label: 'Nước thải & tái sử dụng',
    displayLabel: 'Quản lý nước thải & Tái sử dụng nước thải',
    routeSegment: '3',
  },
  {
    key: 'solid-waste',
    label: 'Chất thải rắn',
    displayLabel: 'Quản lý CTR',
    routeSegment: '4',
  },
  {
    key: 'byproduct-exchange',
    label: 'Trao đổi phụ phẩm',
    displayLabel: 'Trao đổi phụ phẩm',
    routeSegment: '5',
  },
  {
    key: 'emissions',
    label: 'Khí thải',
    displayLabel: 'Quản lý khí thải',
    routeSegment: '6',
  },
] as const;

export type ReportingStepKey = (typeof REPORTING_STEPS)[number]['key'];
