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
    expect(screen.getByText('Tổng Quan')).toBeInTheDocument();
    expect(screen.getByText('Doanh Nghiệp')).toBeInTheDocument();
    expect(screen.getByText('Người Dùng')).toBeInTheDocument();
    expect(screen.getByText('Hồ sơ')).toBeInTheDocument();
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
});
