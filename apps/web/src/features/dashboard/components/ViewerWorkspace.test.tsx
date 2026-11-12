import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ViewerWorkspace } from './ViewerWorkspace';

describe('ViewerWorkspace', () => {
  it('prioritizes read-only metrics and search without mutation controls', () => {
    render(
      <ViewerWorkspace
        filters={['Khu công nghiệp', 'Kỳ báo cáo']}
        metrics={[{ label: 'Doanh nghiệp', value: '128' }]}
        results={[]}
      />,
    );

    expect(screen.getByText('Chỉ xem')).toBeInTheDocument();
    expect(
      screen.getByRole('searchbox', { name: 'Tìm kiếm doanh nghiệp' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Khu công nghiệp')).toBeInTheDocument();
    expect(screen.getByText('128')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /tạo|sửa|xóa|duyệt|nộp/i }),
    ).not.toBeInTheDocument();
  });

  it('updates the selected lookup filter', async () => {
    const user = userEvent.setup();

    render(
      <ViewerWorkspace
        filters={['Khu công nghiệp']}
        metrics={[]}
        results={[]}
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Khu công nghiệp' }));
    await user.click(screen.getByRole('option', { name: 'Tất cả' }));

    expect(
      screen.getByRole('combobox', { name: 'Khu công nghiệp' }),
    ).toHaveTextContent('Tất cả');
  });
});
