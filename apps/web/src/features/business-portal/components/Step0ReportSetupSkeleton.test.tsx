import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Step0ReportSetupSkeleton } from './Step0ReportSetupSkeleton';

describe('Step0ReportSetupSkeleton', () => {
  it('shows the static copy and only skeletons the data-driven fields', () => {
    render(<Step0ReportSetupSkeleton />);

    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByRole('heading', { name: 'Khởi Tạo Báo Cáo Khảo Sát' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Doanh nghiệp')).toBeInTheDocument();
    expect(screen.getByText('Kỳ Báo cáo')).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Đang tải danh sách doanh nghiệp' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: 'Đang tải kỳ báo cáo' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    ).toBeDisabled();
    expect(
      screen.queryByRole('link', { name: 'Quay lại Dashboard' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Quay lại Dashboard')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});
