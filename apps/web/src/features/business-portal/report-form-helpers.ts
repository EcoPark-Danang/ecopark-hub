export const REPORT_STEP_HREFS = {
  general: '/doanh-nghiep/bao-cao/nop-bao-cao/1',
  materials: '/doanh-nghiep/bao-cao/nop-bao-cao/2',
  energy: '/doanh-nghiep/bao-cao/nop-bao-cao/3',
  water: '/doanh-nghiep/bao-cao/nop-bao-cao/4',
  wastewater: '/doanh-nghiep/bao-cao/nop-bao-cao/5',
  emissions: '/doanh-nghiep/bao-cao/nop-bao-cao/6',
  waste: '/doanh-nghiep/bao-cao/nop-bao-cao/7',
  compliance: '/doanh-nghiep/bao-cao/nop-bao-cao/8',
  review: '/doanh-nghiep/bao-cao/nop-bao-cao/9',
} as const;

export function isAllowedReportFile(file: File): boolean {
  const allowed = ['pdf', 'doc', 'docx', 'zip'];
  const extension = file.name.split('.').pop()?.toLowerCase();

  return Boolean(
    extension && allowed.includes(extension) && file.size <= 25 * 1024 * 1024,
  );
}

export function simulateReportSave(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 120);
  });
}
