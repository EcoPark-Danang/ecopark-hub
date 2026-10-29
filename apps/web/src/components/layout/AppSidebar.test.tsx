import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppSidebar } from './AppSidebar';
import { SidebarProvider } from './SidebarContext';

vi.mock('next/navigation', () => ({
  usePathname: () => '/quan-tri/nguoi-dung',
}));

describe('AppSidebar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders brand, navigation items and live status indicator', () => {
    render(
      <SidebarProvider>
        <AppSidebar mockEnabled={false} role="admin" />
      </SidebarProvider>,
    );

    expect(screen.getByText('Ecopark Hub')).toBeInTheDocument();
    expect(screen.getByText('Tổng Quan')).toBeInTheDocument();
    expect(screen.getByText('Doanh Nghiệp')).toBeInTheDocument();
    expect(screen.getByText('Người Dùng')).toBeInTheDocument();
    expect(screen.getByText('Hồ sơ')).toBeInTheDocument();
    expect(screen.getByText(/Hệ thống: Trực tuyến/i)).toBeInTheDocument();
  });

  it('shows mock badge when mockEnabled is true', () => {
    render(
      <SidebarProvider>
        <AppSidebar mockEnabled={true} role="admin" />
      </SidebarProvider>,
    );

    expect(screen.getByText('Dữ liệu mô phỏng')).toBeInTheDocument();
  });

  it('toggles collapse mode when clicking collapse button', () => {
    render(
      <SidebarProvider>
        <AppSidebar mockEnabled={false} role="admin" />
      </SidebarProvider>,
    );

    const collapseButton = screen.getByRole('button', {
      name: /Thu gọn thanh điều hướng/i,
    });
    fireEvent.click(collapseButton);

    // After collapsing, expand button appears
    expect(
      screen.getByRole('button', { name: /Mở rộng thanh điều hướng/i }),
    ).toBeInTheDocument();
  });
});
