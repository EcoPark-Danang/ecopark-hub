import type { MonitoringResultFile } from './types';

/** Number of bytes in one binary kilobyte (`1024`). */
const KILOBYTE = 1024;

/**
 * Number of bytes in one binary megabyte (`1024 * 1024`), used as the threshold
 * for switching from `KB` to `MB` output.
 */
const MEGABYTE = KILOBYTE * 1024;

/**
 * `vi-VN` number formatter that renders megabyte sizes with exactly one
 * fractional digit using a comma decimal separator (e.g., `2,4`).
 */
const megabyteFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Uppercase display labels mapped exhaustively to each supported monitoring
 * result file format (`pdf`, `xlsx`, `docx`).
 *
 * @example
 * FILE_FORMAT_LABELS.xlsx // 'XLSX'
 */
export const FILE_FORMAT_LABELS = {
  pdf: 'PDF',
  xlsx: 'XLSX',
  docx: 'DOCX',
} as const satisfies Record<MonitoringResultFile['format'], string>;

/**
 * Formats a byte count into a human-readable Vietnamese file size label.
 *
 * Uses `vi-VN` 1-decimal `MB` formatting when `sizeBytes >= MEGABYTE`, or
 * rounds to whole `KB` with a minimum of `1 KB` below that threshold.
 *
 * @param sizeBytes - File size in bytes.
 * @returns Formatted file size string in `MB` or `KB`.
 *
 * @example
 * formatFileSize(2_516_582) // '2,4 MB'
 * formatFileSize(880_640) // '860 KB'
 * formatFileSize(200) // '1 KB'
 */
export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes >= MEGABYTE) {
    return `${megabyteFormatter.format(sizeBytes / MEGABYTE)} MB`;
  }

  return `${Math.max(1, Math.round(sizeBytes / KILOBYTE))} KB`;
}

/**
 * Parses a `YYYY-MM-DDTHH:mm` upload timestamp manually into `DD/MM/YYYY` and
 * `HH:mm` segments so the formatted output never shifts with the runtime time
 * zone.
 *
 * @param uploadedAt - Local upload timestamp string (`YYYY-MM-DDTHH:mm`).
 * @returns Object containing the formatted `date` (`DD/MM/YYYY`) and `time` (`HH:mm`).
 */
function splitUploadedAt(uploadedAt: string) {
  // Parsed by hand so the output never shifts with the runtime time zone.
  const [date = '', time = ''] = uploadedAt.split('T');
  const [year, month, day] = date.split('-');

  return { date: `${day}/${month}/${year}`, time: time.slice(0, 5) };
}

/**
 * Formats a local `YYYY-MM-DDTHH:mm` upload timestamp into `DD/MM/YYYY` without
 * runtime time-zone conversion.
 *
 * @param uploadedAt - Local upload timestamp string (`YYYY-MM-DDTHH:mm`).
 * @returns Date string formatted as `DD/MM/YYYY`.
 *
 * @example
 * formatUploadDate('2026-10-08T09:12') // '08/10/2026'
 */
export function formatUploadDate(uploadedAt: string): string {
  return splitUploadedAt(uploadedAt).date;
}

/**
 * Formats a local `YYYY-MM-DDTHH:mm` upload timestamp into `DD/MM/YYYY HH:mm`,
 * omitting the time segment when absent.
 *
 * @param uploadedAt - Local upload timestamp string (`YYYY-MM-DDTHH:mm`).
 * @returns Date-time string formatted as `DD/MM/YYYY HH:mm`, or `DD/MM/YYYY` if no time is present.
 *
 * @example
 * formatUploadDateTime('2026-10-08T09:12') // '08/10/2026 09:12'
 */
export function formatUploadDateTime(uploadedAt: string): string {
  const { date, time } = splitUploadedAt(uploadedAt);

  return time ? `${date} ${time}` : date;
}

/**
 * Composes the ` · `-delimited metadata summary shown beneath each row in the
 * monitoring file list (`category · periodLabel · fileSize · uploadDate`).
 *
 * @param file - Monitoring result file record.
 * @returns Single-line list metadata summary string.
 *
 * @example
 * describeFileListMeta(file) // 'Nước thải · Quý III/2026 · 2,4 MB · 08/10/2026'
 */
export function describeFileListMeta(file: MonitoringResultFile): string {
  return [
    file.category,
    file.periodLabel,
    formatFileSize(file.sizeBytes),
    formatUploadDate(file.uploadedAt),
  ].join(' · ');
}

/**
 * Composes the ` · `-delimited metadata summary shown in the monitoring file
 * preview header (`category · periodLabel · Tải lên bởi <uploadedBy> · uploadDateTime`).
 *
 * @param file - Monitoring result file record.
 * @returns Single-line preview header metadata summary string.
 *
 * @example
 * describeFilePreviewMeta(file)
 * // 'Nước thải · Quý III/2026 · Tải lên bởi Lê Thu Trang · 08/10/2026 09:12'
 */
export function describeFilePreviewMeta(file: MonitoringResultFile): string {
  return [
    file.category,
    file.periodLabel,
    `Tải lên bởi ${file.uploadedBy}`,
    formatUploadDateTime(file.uploadedAt),
  ].join(' · ');
}

/**
 * Normalizes a string for search comparison by stripping Unicode diacritics
 * (NFD), mapping `đ`/`Đ` to `d`, lowercasing, collapsing whitespace,
 * underscores, and hyphens to single spaces, and trimming.
 *
 * @param value - Raw string to normalize.
 * @returns Normalized lowercase search string.
 */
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
 * Filters monitoring result files via case-, accent-, and separator-insensitive
 * substring matching on `file.fileName`.
 *
 * Spaces, underscores, and hyphens are treated as interchangeable, and `files`
 * is returned unchanged when `query` normalizes to an empty string.
 *
 * @param files - Candidate list of monitoring result files.
 * @param query - User search query.
 * @returns Matching monitoring result files, or `files` unchanged when `query` is blank.
 *
 * @example
 * filterFilesByName(files, 'khí thải')
 * // Matches 'Khi_thai_lo_hoi_Q3_2026.xlsx' and 'Mau_khi_thai_Q2_2026.pdf'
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
