export type MonitoringFileFormat = 'pdf' | 'xlsx' | 'docx';

export type MonitoringResultFile = {
  id: string;
  fileName: string;
  format: MonitoringFileFormat;
  /** Monitoring category, e.g. "Nước thải". */
  category: string;
  /** Reporting period label, e.g. "Quý III/2026". */
  periodLabel: string;
  sizeBytes: number;
  /** Local upload time as `YYYY-MM-DDTHH:mm`. */
  uploadedAt: string;
  uploadedBy: string;
  /** Original file location; absent for illustrative rows. */
  url?: string;
};
