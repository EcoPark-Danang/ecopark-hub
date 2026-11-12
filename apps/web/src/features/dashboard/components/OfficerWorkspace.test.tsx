import type { Route } from 'next';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { OfficerWorkspace } from './OfficerWorkspace';

describe('OfficerWorkspace', () => {
  it('surfaces review queues and abnormal enterprise signals', () => {
    render(
      <OfficerWorkspace
        anomalies={[{ label: 'Xả thải vượt ngưỡng', severity: 'Cao' }]}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        filters={['Khu công nghiệp', 'Mức độ']}
        overdue={['Công ty Minh Phát']}
        queue={['Báo cáo Quý III/2026']}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Chờ duyệt' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Quá hạn' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Tín hiệu bất thường' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Xả thải vượt ngưỡng')).toBeInTheDocument();
    expect(screen.getByText('Mức độ: Cao')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Duyệt báo cáo' })).toHaveAttribute(
      'href',
      '/bao-cao/duyet',
    );
    expect(
      screen.getByRole('link', { name: 'Tạo báo cáo doanh nghiệp' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao/1');
  });

  it('updates the selected review filter', async () => {
    const user = userEvent.setup();

    render(
      <OfficerWorkspace
        anomalies={[]}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        filters={['Khu công nghiệp']}
        overdue={[]}
        queue={[]}
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Khu công nghiệp' }));
    await user.click(screen.getByRole('option', { name: 'Tất cả' }));

    expect(
      screen.getByRole('combobox', { name: 'Khu công nghiệp' }),
    ).toHaveTextContent('Tất cả');
  });
});
