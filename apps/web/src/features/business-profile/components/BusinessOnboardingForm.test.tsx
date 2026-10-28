import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmBusinessOnboarding } from '../api/business-profile.api';
import { BusinessOnboardingForm } from './BusinessOnboardingForm';

const replace = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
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
  onboardedAt: null,
};

function renderForm() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BusinessOnboardingForm business={business} />
    </QueryClientProvider>,
  );
}

describe('BusinessOnboardingForm', () => {
  beforeEach(() => {
    confirmMock.mockReset();
    replace.mockReset();
    refresh.mockReset();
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
  });
});
