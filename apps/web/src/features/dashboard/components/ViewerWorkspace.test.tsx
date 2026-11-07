import { render, screen } from '@testing-library/react';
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
});
