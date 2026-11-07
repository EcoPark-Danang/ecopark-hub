import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { OfficerWorkspace } from './OfficerWorkspace';

describe('OfficerWorkspace', () => {
  it('surfaces review queues and abnormal enterprise signals', () => {
    render(
      <OfficerWorkspace
        anomalies={[{ label: 'Xả thải vượt ngưỡng', severity: 'Cao' }]}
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
  });
});
