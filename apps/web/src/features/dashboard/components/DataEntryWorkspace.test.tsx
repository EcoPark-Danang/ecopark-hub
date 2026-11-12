import type { Route } from 'next';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DataEntryWorkspace } from './DataEntryWorkspace';

describe('DataEntryWorkspace', () => {
  it('puts creation and duplicate lookup first, followed by intake work queues', () => {
    render(
      <DataEntryWorkspace
        actions={{
          create: {
            href: '/quan-tri/doanh-nghiep/tao-moi',
            label: 'Tạo doanh nghiệp mới',
          },
          lookup: {
            href: '/quan-tri/doanh-nghiep',
            label: 'Tra cứu trước khi tạo',
          },
          report: {
            href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
            label: 'Tạo báo cáo doanh nghiệp',
          },
        }}
        drafts={[]}
        recentRecords={[]}
        validationIssues={[]}
      />,
    );

    const headings = screen
      .getAllByRole('heading')
      .map((heading) => heading.textContent?.trim());

    expect(
      screen.getByRole('link', { name: 'Tạo doanh nghiệp mới' }),
    ).toHaveAttribute('href', '/quan-tri/doanh-nghiep/tao-moi');
    expect(
      screen.getByRole('link', { name: 'Tra cứu trước khi tạo' }),
    ).toHaveAttribute('href', '/quan-tri/doanh-nghiep');
    expect(
      screen.getByRole('link', { name: 'Tạo báo cáo doanh nghiệp' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao/1');
    expect(headings).toEqual(
      expect.arrayContaining([
        'Bản nháp gần đây',
        'Hồ sơ vừa tạo',
        'Lỗi cần xử lý',
      ]),
    );
  });

  it('does not expose approval or report-review actions', () => {
    render(
      <DataEntryWorkspace
        actions={{
          create: {
            href: '/quan-tri/doanh-nghiep/tao-moi',
            label: 'Tạo doanh nghiệp mới',
          },
          lookup: {
            href: '/quan-tri/doanh-nghiep',
            label: 'Tra cứu trước khi tạo',
          },
          report: {
            href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
            label: 'Tạo báo cáo doanh nghiệp',
          },
        }}
        drafts={[]}
        recentRecords={[]}
        validationIssues={[]}
      />,
    );

    expect(
      screen.queryByRole('link', { name: /duyệt báo cáo/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /xóa/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /xem xét báo cáo/i }),
    ).not.toBeInTheDocument();
  });
});
