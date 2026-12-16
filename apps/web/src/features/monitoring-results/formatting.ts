import type { MonitoringResultFile } from './types';

const KILOBYTE = 1024;
const MEGABYTE = KILOBYTE * 1024;

const megabyteFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export const FILE_FORMAT_LABELS = {
  pdf: 'PDF',
  xlsx: 'XLSX',
  docx: 'DOCX',
} as const satisfies Record<MonitoringResultFile['format'], string>;

/** 2_516_582 → "2,4 MB"; 880_640 → "860 KB". */
export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes >= MEGABYTE) {
    return `${megabyteFormatter.format(sizeBytes / MEGABYTE)} MB`;
  }

  return `${Math.max(1, Math.round(sizeBytes / KILOBYTE))} KB`;
}

function splitUploadedAt(uploadedAt: string) {
  // Parsed by hand so the output never shifts with the runtime time zone.
  const [date = '', time = ''] = uploadedAt.split('T');
  const [year, month, day] = date.split('-');

  return { date: `${day}/${month}/${year}`, time: time.slice(0, 5) };
}

/** "2026-10-08T09:12" → "08/10/2026". */
export function formatUploadDate(uploadedAt: string): string {
  return splitUploadedAt(uploadedAt).date;
}

/** "2026-10-08T09:12" → "08/10/2026 09:12". */
export function formatUploadDateTime(uploadedAt: string): string {
  const { date, time } = splitUploadedAt(uploadedAt);

  return time ? `${date} ${time}` : date;
}

export function describeFileListMeta(file: MonitoringResultFile): string {
  return [
    file.category,
    file.periodLabel,
    formatFileSize(file.sizeBytes),
    formatUploadDate(file.uploadedAt),
  ].join(' · ');
}

export function describeFilePreviewMeta(file: MonitoringResultFile): string {
  return [
    file.category,
    file.periodLabel,
    `Tải lên bởi ${file.uploadedBy}`,
    formatUploadDateTime(file.uploadedAt),
  ].join(' · ');
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .trim();
}

/**
 * Case- and accent-insensitive match on the file name; spaces, underscores and
 * hyphens are interchangeable so "khí thải" finds "Khi_thai_...".
 */
export function filterFilesByName(
  files: readonly MonitoringResultFile[],
  query: string,
): readonly MonitoringResultFile[] {
  const needle = normalize(query);

  if (!needle) {
    return files;
  }

  return files.filter((file) => normalize(file.fileName).includes(needle));
}
