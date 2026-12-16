import { describe, expect, it } from 'vitest';

import {
  describeFileListMeta,
  describeFilePreviewMeta,
  filterFilesByName,
  formatFileSize,
} from './formatting';
import { SAMPLE_MONITORING_FILES } from './sample-data';

describe('formatFileSize', () => {
  it('uses Vietnamese decimals for megabytes and whole kilobytes below', () => {
    expect(formatFileSize(2_516_582)).toBe('2,4 MB');
    expect(formatFileSize(880_640)).toBe('860 KB');
    expect(formatFileSize(200)).toBe('1 KB');
  });
});

describe('file meta lines', () => {
  const [file] = SAMPLE_MONITORING_FILES;

  it('describes a list row', () => {
    expect(describeFileListMeta(file!)).toBe(
      'Nước thải · Quý III/2026 · 2,4 MB · 08/10/2026',
    );
  });

  it('describes the preview header', () => {
    expect(describeFilePreviewMeta(file!)).toBe(
      'Nước thải · Quý III/2026 · Tải lên bởi Lê Thu Trang · 08/10/2026 09:12',
    );
  });
});

describe('filterFilesByName', () => {
  it('returns every file for a blank query', () => {
    expect(filterFilesByName(SAMPLE_MONITORING_FILES, '  ')).toHaveLength(5);
  });

  it('ignores case and Vietnamese accents', () => {
    const names = filterFilesByName(SAMPLE_MONITORING_FILES, 'KHÍ THẢI').map(
      (file) => file.fileName,
    );

    expect(names).toEqual([
      'Khi_thai_lo_hoi_Q3_2026.xlsx',
      'Mau_khi_thai_Q2_2026.pdf',
    ]);
  });
});
