import { describe, expect, it } from 'vitest';

import { DEFAULT_BUSINESS_SEARCH_FILTERS } from './constants';
import {
  countByStatus,
  describeActiveFilters,
  filterBusinesses,
  normalizeSearchText,
} from './filtering';
import { SAMPLE_BUSINESSES } from './sample-data';
import type { BusinessSearchFilters } from './types';

function withFilters(changes: Partial<BusinessSearchFilters>) {
  return { ...DEFAULT_BUSINESS_SEARCH_FILTERS, ...changes };
}

function names(filters: BusinessSearchFilters, query = '') {
  return filterBusinesses(SAMPLE_BUSINESSES, filters, query).map(
    (business) => business.name,
  );
}

describe('business search filtering', () => {
  it('returns every 2026 business with the default filters', () => {
    expect(names(DEFAULT_BUSINESS_SEARCH_FILTERS)).toHaveLength(12);
  });

  it('matches the query against name, tax code and report code without diacritics', () => {
    expect(normalizeSearchText('Hóa chất Đông Á')).toBe('hoa chat dong a');
    expect(names(DEFAULT_BUSINESS_SEARCH_FILTERS, 'hoa chat dong')).toEqual([
      'Cty TNHH Hóa chất Đông Á',
    ]);
    expect(names(DEFAULT_BUSINESS_SEARCH_FILTERS, '0401230002')).toEqual([
      'Cty CP Điện tử Sao Mai',
    ]);
    expect(names(DEFAULT_BUSINESS_SEARCH_FILTERS, 'BC-2026-0005')).toEqual([
      'Cty TNHH May mặc Hải Vân',
    ]);
  });

  it('combines zone, industry and business kind filters', () => {
    expect(
      names(
        withFilters({
          zones: ['Phân khu A'],
          industries: ['Bao bì nhựa', 'Cơ khí'],
          kind: 'domestic',
        }),
      ),
    ).toEqual([
      'Cty TNHH Bao bì Minh Long',
      'Cty TNHH Cơ khí An Phú',
      'Cty TNHH Cơ khí Chính xác Liên Chiểu',
    ]);
  });

  it('keeps businesses with any of the selected waste sources', () => {
    const result = names(withFilters({ wasteSources: ['air'] }));
    expect(result).toContain('Cty TNHH Cơ khí An Phú');
    expect(result).not.toContain('Cty CP Điện tử Sao Mai');
  });

  it('applies the total waste threshold in either unit', () => {
    const aboveTonnes = withFilters({
      threshold: { direction: 'above', value: '900', unit: 'tonnes' },
    });
    const belowKilograms = withFilters({
      threshold: { direction: 'below', value: '60000', unit: 'kilograms' },
    });

    expect(names(aboveTonnes)).toEqual([
      'Cty TNHH Hóa chất Đông Á',
      'Cty TNHH Nhựa Kỹ thuật Tân Á',
    ]);
    expect(names(belowKilograms)).toEqual([
      'Cty CP Điện tử Sao Mai',
      'Cty TNHH May mặc Hải Vân',
    ]);
  });

  it('filters by quarter and by date range', () => {
    const quarterOne = withFilters({
      time: { ...DEFAULT_BUSINESS_SEARCH_FILTERS.time, periodType: 'q1' },
    });
    const range = withFilters({
      time: {
        ...DEFAULT_BUSINESS_SEARCH_FILTERS.time,
        mode: 'range',
        from: '2026-11-01',
        to: '2026-12-31',
      },
    });

    expect(names(quarterOne)).toEqual([
      'Cty TNHH Bao bì Minh Long',
      'Cty CP Điện tử Sao Mai',
      'Cty TNHH Dệt may Hòa Khánh',
    ]);
    expect(names(range)).toEqual([
      'Cty TNHH Cơ khí Chính xác Liên Chiểu',
      'Cty CP Hóa chất Miền Trung',
    ]);
    expect(
      names(
        withFilters({
          time: { ...DEFAULT_BUSINESS_SEARCH_FILTERS.time, year: 2025 },
        }),
      ),
    ).toEqual([]);
  });

  it('filters by report status and unread comments', () => {
    expect(
      names(withFilters({ statuses: ['rejected', 'overdue'] })),
    ).toHaveLength(3);
    expect(names(withFilters({ unreadCommentsOnly: true }))).toEqual([
      'Cty TNHH Cơ khí An Phú',
      'Cty CP Thực phẩm Sông Hàn',
      'Cty TNHH Linh kiện Điện tử Kyoto',
    ]);
  });

  it('counts statuses without applying the status selection itself', () => {
    const counts = countByStatus(
      SAMPLE_BUSINESSES,
      withFilters({ statuses: ['draft'], kind: 'fdi' }),
      '',
    );

    expect(counts).toEqual({
      under_review: 2,
      approved: 1,
      rejected: 1,
      overdue: 1,
      draft: 0,
    });
  });

  it('describes the applied filters as pills', () => {
    expect(
      describeActiveFilters(
        withFilters({
          wasteSources: ['solid', 'water'],
          threshold: { direction: 'above', value: '500', unit: 'tonnes' },
        }),
      ),
    ).toEqual([
      'Trong nước / FDI: Tất cả',
      'Nguồn thải: Nước, Rắn',
      'Tổng thải trên 500 tấn/năm',
      'Theo kỳ: Năm 2026',
    ]);
  });
});
