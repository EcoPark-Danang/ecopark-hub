export const REPORTING_STEPS = [
  { key: 'general', label: 'Thông tin chung', routeSegment: 'thong-tin-chung' },
  { key: 'materials', label: 'Nguyên liệu', routeSegment: 'nguyen-lieu' },
  { key: 'energy', label: 'Năng lượng', routeSegment: 'nang-luong' },
  { key: 'water', label: 'Nước', routeSegment: 'nuoc' },
  { key: 'wastewater', label: 'Nước thải', routeSegment: 'nuoc-thai' },
  { key: 'emissions', label: 'Khí thải', routeSegment: 'khi-thai' },
  { key: 'waste', label: 'Chất thải', routeSegment: 'chat-thai' },
  { key: 'compliance', label: 'Tuân thủ', routeSegment: 'tuan-thu' },
  { key: 'review', label: 'Xác nhận và nộp', routeSegment: 'xac-nhan-va-nop' },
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
