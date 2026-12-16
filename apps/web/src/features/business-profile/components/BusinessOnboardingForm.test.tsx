import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { confirmBusinessOnboarding } from '../api/business-profile.api';
import { BusinessOnboardingForm } from './BusinessOnboardingForm';

const replace = vi.fn();
const refresh = vi.fn();
let currentPathname = '/doanh-nghiep/xac-nhan-thong-tin';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
  usePathname: () => currentPathname,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../api/business-profile.api', () => ({
  confirmBusinessOnboarding: vi.fn(),
}));

const confirmMock = vi.mocked(confirmBusinessOnboarding);
const business = {
  id: 8,
  name: 'Công ty Manual Swagger',
  taxCode: '0400002099',
  email: 'manual-new-business@ecopark.local',
  phone: '0900002099',
  address: 'KCN Hòa Khánh, Đà Nẵng',
  operatingStatus: 'active' as const,
  isFdi: false,
  reportCycleTypeId: 1,
  zone: { id: 1, name: 'Khu công nghiệp Hòa Khánh' },
  reportCycleType: { id: 1, name: 'Hàng tháng' },
  reportCycleTypes: [
    { id: 1, name: 'Hàng tháng' },
    { id: 2, name: 'Hàng quý' },
  ],
  reportCycleLockedYear: null as number | null,
  onboardedAt: null,
};

function renderForm(overrides: Partial<typeof business> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BusinessOnboardingForm business={{ ...business, ...overrides }} />
    </QueryClientProvider>,
  );
}

describe('BusinessOnboardingForm', () => {
  beforeEach(() => {
    currentPathname = '/doanh-nghiep/xac-nhan-thong-tin';
    confirmMock.mockReset();
    replace.mockReset();
    refresh.mockReset();
    vi.mocked(toast.success).mockReset();
  });

  it('prefills business data and keeps tax code and zone read-only', () => {
    renderForm();

    expect(screen.getByLabelText('Tên doanh nghiệp')).toHaveValue(
      business.name,
    );
    expect(screen.getByLabelText('Mã số thuế')).toHaveValue(business.taxCode);
    expect(screen.getByLabelText('Mã số thuế')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Khu công nghiệp')).toHaveValue(
      business.zone.name,
    );
    expect(screen.getByLabelText('Khu công nghiệp')).toHaveAttribute(
      'readonly',
    );
    expect(screen.queryByRole('link', { name: 'Hủy' })).not.toBeInTheDocument();
  });

  it('confirms editable information and opens the business portal', async () => {
    confirmMock.mockResolvedValue({ ...business, onboardedAt: new Date() });
    renderForm();

    fireEvent.change(screen.getByLabelText('Tên doanh nghiệp'), {
      target: { value: 'Công ty Manual Đã xác nhận' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận thông tin' }));

    await waitFor(() =>
      expect(confirmMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Công ty Manual Đã xác nhận',
          email: business.email,
          reportCycleTypeId: 1,
        }),
      ),
    );
    expect(replace).toHaveBeenCalledWith('/doanh-nghiep');
    expect(refresh).toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('renders edit labels and redirects back to business info on edit path', async () => {
    currentPathname = '/doanh-nghiep/thong-tin/chinh-sua';
    confirmMock.mockResolvedValue({ ...business, onboardedAt: new Date() });
    renderForm();

    expect(screen.getByRole('link', { name: 'Hủy' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/thong-tin',
    );
    expect(
      screen.queryByRole('button', { name: 'Xác nhận thông tin' }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Tên doanh nghiệp'), {
      target: { value: 'Công ty Manual Đã cập nhật' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() =>
      expect(confirmMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Công ty Manual Đã cập nhật',
          email: business.email,
          reportCycleTypeId: 1,
        }),
      ),
    );
    expect(toast.success).toHaveBeenCalledWith(
      'Đã cập nhật thông tin doanh nghiệp.',
    );
    expect(replace).toHaveBeenCalledWith('/doanh-nghiep/thong-tin');
    expect(refresh).toHaveBeenCalled();
  });

  it('disables the cycle select and explains the lock', () => {
    renderForm({ reportCycleLockedYear: 2026 });

    expect(
      screen.getByRole('combobox', { name: 'Chu kỳ báo cáo' }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        'Chu kỳ báo cáo năm 2026 đã cố định, có thể đổi từ 01/01/2027',
      ),
    ).toBeInTheDocument();
  });

  it('keeps the cycle select enabled when not locked', () => {
    renderForm();

    expect(
      screen.getByRole('combobox', { name: 'Chu kỳ báo cáo' }),
    ).toBeEnabled();
    expect(screen.queryByText(/đã cố định/)).not.toBeInTheDocument();
  });

  it('maps CYCLE_LOCKED_FOR_YEAR by code to the lock message', async () => {
    confirmMock.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'CYCLE_LOCKED_FOR_YEAR',
        message: 'ignored',
        details: { year: 2026, changeAllowedFrom: '2027-01-01' },
      }),
    );
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận thông tin' }));

    expect(
      (
        await screen.findAllByText(
          'Chu kỳ báo cáo năm 2026 đã cố định, có thể đổi từ 01/01/2027',
        )
      ).length,
    ).toBeGreaterThan(0);
  });
});
