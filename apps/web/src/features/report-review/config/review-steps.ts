import type { ReportStepKey } from '@ecopark-hub/api-contract';

export type ReviewStepConfig = {
  key: ReportStepKey;
  routeSegment: string;
  shortLabel: string;
  title: string;
};

export const REVIEW_STEPS = [
  {
    key: 'general-production',
    routeSegment: '1',
    shortLabel: 'TT chung & Sản xuất',
    title: 'Thông tin chung Doanh nghiệp & Hoạt động Sản xuất - Năng lượng',
  },
  {
    key: 'environment-eco-industrial',
    routeSegment: '2',
    shortLabel: 'Quản lý MT & KCN Sinh thái',
    title: 'Quản lý Môi trường & Mô hình KCN Sinh thái',
  },
  {
    key: 'wastewater-reuse',
    routeSegment: '3',
    shortLabel: 'Nước thải & Tái sử dụng',
    title: 'Nước thải & Tái sử dụng nước',
  },
  {
    key: 'solid-waste',
    routeSegment: '4',
    shortLabel: 'Quản lý & Xử lý CTR',
    title: 'Quản lý & Xử lý Chất thải rắn',
  },
  {
    key: 'byproduct-exchange',
    routeSegment: '5',
    shortLabel: 'Trao đổi CTR & Phế phẩm',
    title: 'Trao đổi Chất thải rắn & Phế phẩm',
  },
  {
    key: 'emissions',
    routeSegment: '6',
    shortLabel: 'Khí thải',
    title: 'Quản lý Khí thải',
  },
] as const satisfies readonly ReviewStepConfig[];

export function findReviewStepBySegment(
  segment: string | null | undefined,
): ReviewStepConfig | undefined {
  return REVIEW_STEPS.find((step) => step.routeSegment === segment);
}

export function getReviewStepHref(reportId: number, step: ReviewStepConfig) {
  return `/bao-cao/duyet/${reportId}/${step.routeSegment}` as const;
}
