import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppSidebar } from './AppSidebar';
import { BrandMark } from './BrandMark';
import { SidebarProvider } from './SidebarContext';

vi.mock('next/navigation', () => ({
  usePathname: () => '/quan-tri/nguoi-dung',
}));

describe('AppSidebar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('gives the large brand variant an explicit responsive width', () => {
    render(<BrandMark size="large" />);

    expect(
      document.querySelector('img[src*="ecopark-light-logo.png"]')
        ?.parentElement,
    ).toHaveClass('w-80', 'max-w-[calc(100vw-2rem)]');
  });

  it('keeps the public brand link at the root by default', () => {
    render(<BrandMark size="large" />);

    expect(screen.getByRole('link', { name: 'Ecopark Hub' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('renders brand, navigation items and live status indicator', () => {
    render(
      <SidebarProvider>
        <AppSidebar mockEnabled={false} role="admin" />
      </SidebarProvider>,
    );

    expect(screen.getByText('Ecopark Hub')).toBeInTheDocument();
    expect(
      screen.getAllByRole('img', { name: 'Ecopark Innovation Hub' }),
    ).toHaveLength(2);
    expect(
      document.querySelector('img[src*="ecopark-light-logo.png"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('img[src*="ecopark-dark-logo.png"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('img[src*="ecopark-light-logo.png"]')
        ?.parentElement,
    ).not.toHaveClass('rounded-xl');
    expect(
      document.querySelector('img[src*="ecopark-light-logo.png"]')
        ?.parentElement,
    ).not.toHaveClass('bg-white', 'shadow-xs');
    expect(screen.getByText('Tổng quan')).toBeInTheDocument();
    expect(screen.getByText('Doanh nghiệp')).toBeInTheDocument();
    expect(screen.queryByText('Doanh nghiệp 360')).not.toBeInTheDocument();
    expect(screen.getByText('Báo cáo')).toBeInTheDocument();
    expect(screen.getByText('Tái chế & Phế phẩm')).toBeInTheDocument();
    expect(screen.getByText('Quản trị hệ thống')).toBeInTheDocument();
    expect(screen.getByText('Danh sách doanh nghiệp')).toBeInTheDocument();
    expect(screen.getByText('Người Dùng')).toBeInTheDocument();
    expect(screen.queryByText('Hồ sơ')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Người Dùng' })).toHaveClass(
      'bg-primary',
    );
    expect(screen.getByText(/Hệ thống: Trực tuyến/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ecopark Hub' })).toHaveAttribute(
      'href',
      '/quan-tri',
    );
  });

  it('links business users directly to the business home', () => {
    render(
      <SidebarProvider>
        <AppSidebar mockEnabled={false} role="business" />
      </SidebarProvider>,
    );

    expect(screen.getByRole('link', { name: 'Ecopark Hub' })).toHaveAttribute(
      'href',
      '/doanh-nghiep',
    );
    expect(screen.getByText('Tổng quan')).toBeInTheDocument();
    expect(screen.getByText('Doanh nghiệp 360')).toBeInTheDocument();
    expect(screen.getByText('Báo cáo')).toBeInTheDocument();
    expect(screen.queryByText('Quản trị hệ thống')).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Bảng điều khiển' }),
    ).toHaveAttribute('href', '/doanh-nghiep');
    expect(
      screen.getByRole('link', { name: 'Thông tin doanh nghiệp' }),
    ).toHaveAttribute('href', '/doanh-nghiep/thong-tin');
    expect(
      screen.getByRole('link', { name: 'Kết quả quan trắc' }),
    ).toHaveAttribute('href', '/doanh-nghiep/quan-trac');
    expect(screen.getByRole('link', { name: 'Nộp báo cáo' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao',
    );
  });

  it('links a section heading to its first child route', () => {
    render(
      <SidebarProvider>
        <AppSidebar mockEnabled={false} role="admin" />
      </SidebarProvider>,
    );

    expect(screen.getByRole('link', { name: 'Tổng quan' })).toHaveAttribute(
      'href',
      '/quan-tri',
    );
  });

  it.each(['admin', 'officer', 'viewer', 'data_entry', 'business'] as const)(
    'uses the shared sectioned sidebar shell for %s',
    (role) => {
      render(
        <SidebarProvider>
          <AppSidebar mockEnabled={false} role={role} />
        </SidebarProvider>,
      );

      expect(document.querySelector('aside')).toHaveClass('w-64');
      expect(
        screen.getByRole('navigation', { name: 'Điều hướng chính' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Tổng quan' }),
      ).toBeInTheDocument();
    },
  );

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
    expect(
      screen.getAllByRole('img', { name: 'Ecopark Innovation Hub' }),
    ).toHaveLength(2);
    expect(
      document.querySelector('img[src*="logo-light.png"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('img[src*="logo-dark.png"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelector('img[src*="ecopark-light-logo.png"]'),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector('img[src*="ecopark-dark-logo.png"]'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'Người Dùng' }),
    ).toBeInTheDocument();
  });

  it('starts collapsed when the server restores the saved preference', () => {
    render(
      <SidebarProvider initialCollapsed>
        <AppSidebar mockEnabled={false} role="admin" />
      </SidebarProvider>,
    );

    expect(
      screen.getByRole('button', { name: /Mở rộng thanh điều hướng/i }),
    ).toBeInTheDocument();
    expect(document.querySelector('aside')).toHaveClass('w-[72px]');
  });

  it('shows one group icon with a flyout submenu when collapsed', () => {
    render(
      <SidebarProvider initialCollapsed>
        <AppSidebar mockEnabled={false} role="admin" />
      </SidebarProvider>,
    );

    expect(screen.getByRole('link', { name: 'Tổng quan' })).toHaveAttribute(
      'href',
      '/quan-tri',
    );
    const flyout = screen.getByRole('menu', { name: 'Tổng quan' });
    const flyoutTrigger = flyout.parentElement;
    const searchItem = screen.getByRole('menuitem', {
      name: 'Tra cứu tổng hợp',
    });

    expect(flyout).toBeInTheDocument();
    expect(flyout).toHaveClass('ml-0');
    expect(searchItem).toHaveAttribute('href', '/quan-tri/tra-cuu');
    expect(flyout).toHaveClass('invisible');

    if (!flyoutTrigger) throw new Error('Expected flyout trigger wrapper');

    fireEvent.mouseEnter(flyoutTrigger);
    expect(flyout).toHaveClass('visible');

    fireEvent.click(searchItem);
    expect(flyout).toHaveClass('invisible');
  });
});
