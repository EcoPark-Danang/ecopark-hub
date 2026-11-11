export const REPORTING_STEPS = [
  {
    key: 'general',
    label: 'Thông tin chung',
    displayLabel: 'Thông tin chung DN',
    routeSegment: '1',
  },
  {
    key: 'materials',
    label: 'Nguyên liệu',
    displayLabel: 'Thông tin sản xuất',
    routeSegment: '2',
  },
  {
    key: 'energy',
    label: 'Năng lượng',
    displayLabel: 'Quản lý MT',
    routeSegment: '3',
  },
  {
    key: 'water',
    label: 'Nước',
    displayLabel: 'Mô hình KCN sinh thái',
    routeSegment: '4',
  },
  {
    key: 'wastewater',
    label: 'Nước thải',
    displayLabel: 'Quản lý nước thải',
    routeSegment: '5',
  },
  {
    key: 'emissions',
    label: 'Khí thải',
    displayLabel: 'Tái sử dụng nước thải',
    routeSegment: '6',
  },
  {
    key: 'waste',
    label: 'Chất thải',
    displayLabel: 'Quản lý CTR',
    routeSegment: '7',
  },
  {
    key: 'compliance',
    label: 'Tuân thủ',
    displayLabel: 'Trao đổi phụ phẩm',
    routeSegment: '8',
  },
  {
    key: 'review',
    label: 'Xác nhận và nộp',
    displayLabel: 'Quản lý khí thải',
    routeSegment: '9',
  },
] as const;

export type ReportingStepKey = (typeof REPORTING_STEPS)[number]['key'];

export function getReportingProgress(
  currentStep: ReportingStepKey,
  completedSteps: ReportingStepKey[],
) {
  const uniqueCompletedSteps = REPORTING_STEPS.filter((step) =>
    completedSteps.includes(step.key),
  ).map((step) => step.key);

  return {
    currentStep,
    completedSteps: uniqueCompletedSteps,
    percent: Math.round(
      (uniqueCompletedSteps.length / REPORTING_STEPS.length) * 100,
    ),
  };
}
