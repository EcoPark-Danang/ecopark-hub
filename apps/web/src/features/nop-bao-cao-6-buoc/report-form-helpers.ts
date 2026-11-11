export const REPORT_STEP_HREFS = {
  'general-production': '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc/1',
  'environment-eco-industrial': '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc/2',
  'wastewater-reuse': '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc/3',
  'solid-waste': '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc/4',
  'byproduct-exchange': '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc/5',
  emissions: '/doanh-nghiep/bao-cao/nop-bao-cao-6-buoc/6',
} as const;

export function simulateReportSave(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 120);
  });
}
