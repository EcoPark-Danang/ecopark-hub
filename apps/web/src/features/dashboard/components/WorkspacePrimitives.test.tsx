import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';

import { WorkspaceActionCard } from './WorkspaceActionCard';
import { WorkspaceKpiGrid } from './WorkspaceKpiGrid';
import { WorkspaceSection } from './WorkspaceSection';

describe('workspace dashboard primitives', () => {
  it('renders a semantic section with an optional empty state', () => {
    render(
      <WorkspaceSection
        description="Theo dõi các bản ghi đang cần xử lý."
        title="Bản ghi gần đây"
      >
        <EmptyState
          description="Chưa có bản ghi nào trong hàng đợi."
          title="Không có dữ liệu"
        />
      </WorkspaceSection>,
    );

    expect(
      screen.getByRole('heading', { name: 'Bản ghi gần đây' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Không có dữ liệu')).toBeInTheDocument();
  });

  it('renders KPI values with accessible descriptions and statuses', () => {
    render(
      <WorkspaceKpiGrid
        items={[
          {
            label: 'Đang chờ xử lý',
            value: '12',
            description: 'Cần hoàn tất trong hôm nay',
            status: 'Cần xử lý',
          },
        ]}
      />,
    );

    expect(screen.getByText('Đang chờ xử lý')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Cần hoàn tất trong hôm nay')).toBeInTheDocument();
    expect(screen.getByText('Cần xử lý')).toBeInTheDocument();
  });

  it('renders an action card without hiding the primary action', () => {
    render(
      <WorkspaceActionCard
        action={<Button>Tạo doanh nghiệp mới</Button>}
        description="Kiểm tra trùng trước khi lưu hồ sơ."
        title="Nhập doanh nghiệp"
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Nhập doanh nghiệp' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tạo doanh nghiệp mới' }),
    ).toBeInTheDocument();
  });
});
