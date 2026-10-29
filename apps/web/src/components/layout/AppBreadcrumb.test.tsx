import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppBreadcrumb } from './AppBreadcrumb';

const mockUsePathname = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

describe('AppBreadcrumb', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders breadcrumb segments for nested admin route', () => {
    mockUsePathname.mockReturnValue('/quan-tri/doanh-nghiep/tao-moi');

    render(<AppBreadcrumb />);

    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Quản trị')).toBeInTheDocument();
    expect(screen.getByText('Doanh nghiệp')).toBeInTheDocument();
    expect(screen.getByText('Thêm mới')).toBeInTheDocument();
  });

  it('marks the last item as current page with aria-current="page"', () => {
    mockUsePathname.mockReturnValue('/quan-tri/nguoi-dung');

    render(<AppBreadcrumb />);

    const currentPage = screen.getByText('Người dùng');
    expect(currentPage).toHaveAttribute('aria-current', 'page');
  });

  it('renders root home icon link to /quan-tri for admin routes', () => {
    mockUsePathname.mockReturnValue('/quan-tri/nguoi-dung');

    render(<AppBreadcrumb />);

    const homeLink = screen.getByRole('link', { name: 'Trang chủ' });
    expect(homeLink).toHaveAttribute('href', '/quan-tri');
  });

  it('renders root home icon link to /doanh-nghiep for business routes', () => {
    mockUsePathname.mockReturnValue('/doanh-nghiep/ho-so');

    render(<AppBreadcrumb />);

    const homeLink = screen.getByRole('link', { name: 'Trang chủ' });
    expect(homeLink).toHaveAttribute('href', '/doanh-nghiep');
  });
});
