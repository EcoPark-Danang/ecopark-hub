import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchReportCycleTypes } from '@/features/reporting-periods/api/report-periods.api';

import { createBusiness } from '../api/businesses.api';
import { CreateBusinessForm } from './CreateBusinessForm';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/features/reporting-periods/api/report-periods.api', () => ({
  fetchReportCycleTypes: vi.fn().mockResolvedValue([
    { id: 11, code: 'monthly', name: 'Hàng tháng', monthCount: 1 },
    { id: 17, code: 'bimonthly', name: '2 tháng/lần', monthCount: 2 },
    { id: 12, code: 'quarterly', name: 'Hàng quý', monthCount: 3 },
    { id: 19, code: 'supplementary', name: 'Bổ sung', monthCount: null },
  ]),
}));

vi.mock('../api/businesses.api', () => ({
  createBusiness: vi.fn(),
}));

const createBusinessMock = vi.mocked(createBusiness);
const fetchCycleTypesMock = vi.mocked(fetchReportCycleTypes);

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CreateBusinessForm />
    </QueryClientProvider>,
  );
}

describe('CreateBusinessForm', () => {
  beforeEach(() => {
    createBusinessMock.mockReset();
    push.mockReset();
  });

  it('validates required fields before submitting', async () => {
    renderForm();

    const submitBtn = screen.getByRole('button', { name: /Lưu doanh nghiệp/i });
    await waitFor(() => expect(submitBtn).toBeEnabled());
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Tên doanh nghiệp phải có ít nhất 2 ký tự/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Mã số thuế phải gồm 10 chữ số/i),
      ).toBeInTheDocument();
    });

    expect(createBusinessMock).not.toHaveBeenCalled();
  });

  it('submits valid data to createBusiness API and redirects', async () => {
    createBusinessMock.mockResolvedValueOnce({
      id: 99,
      name: 'Công ty Test Đà Nẵng',
      taxCode: '0409999999',
      email: 'test@danang.vn',
      phone: '0905123456',
      address: 'KCN Hòa Khánh, Đà Nẵng',
      zoneId: 1,
      operatingStatus: 'active',
      isFdi: false,
      reportCycleTypeId: 2,
      createdAt: new Date().toISOString(),
    });

    renderForm();

    fireEvent.change(screen.getByLabelText(/Tên doanh nghiệp/i), {
      target: { value: 'Công ty Test Đà Nẵng' },
    });
    fireEvent.change(screen.getByLabelText(/Mã số thuế/i), {
      target: { value: '0409999999' },
    });
    fireEvent.change(screen.getByLabelText(/Email nhận thông báo/i), {
      target: { value: 'test@danang.vn' },
    });
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), {
      target: { value: '0905123456' },
    });
    fireEvent.change(screen.getByLabelText(/Địa chỉ cơ sở/i), {
      target: { value: 'KCN Hòa Khánh, Đà Nẵng' },
    });

    const submitBtn = screen.getByRole('button', { name: /Lưu doanh nghiệp/i });
    await waitFor(() => expect(submitBtn).toBeEnabled());
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(createBusinessMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Công ty Test Đà Nẵng',
          taxCode: '0409999999',
          email: 'test@danang.vn',
          phone: '0905123456',
          address: 'KCN Hòa Khánh, Đà Nẵng',
        }),
      );
    });

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/quan-tri/doanh-nghiep');
    });
  });

  it('defaults to the quarterly cycle id loaded from the API', async () => {
    createBusinessMock.mockResolvedValueOnce({
      id: 99,
      name: 'Công ty Test Đà Nẵng',
      taxCode: '0409999999',
      email: 'test@danang.vn',
      phone: '0905123456',
      address: 'KCN Hòa Khánh, Đà Nẵng',
      zoneId: 1,
      operatingStatus: 'active',
      createdAt: new Date().toISOString(),
    });
    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText('Chu kỳ báo cáo')).toHaveTextContent(
        'Hàng quý (Mặc định)',
      ),
    );

    fireEvent.change(screen.getByLabelText(/Tên doanh nghiệp/i), {
      target: { value: 'Công ty Test Đà Nẵng' },
    });
    fireEvent.change(screen.getByLabelText(/Mã số thuế/i), {
      target: { value: '0409999999' },
    });
    fireEvent.change(screen.getByLabelText(/Email nhận thông báo/i), {
      target: { value: 'test@danang.vn' },
    });
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), {
      target: { value: '0905123456' },
    });
    fireEvent.change(screen.getByLabelText(/Địa chỉ cơ sở/i), {
      target: { value: 'KCN Hòa Khánh, Đà Nẵng' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Lưu doanh nghiệp/i }));

    await waitFor(() =>
      expect(createBusinessMock).toHaveBeenCalledWith(
        expect.objectContaining({ reportCycleTypeId: 12 }),
      ),
    );
  });

  it('blocks submit while the cycle options are loading', () => {
    fetchCycleTypesMock.mockReturnValueOnce(new Promise(() => undefined));
    renderForm();

    expect(
      screen.getByRole('button', { name: /Lưu doanh nghiệp/i }),
    ).toBeDisabled();
    expect(screen.getByLabelText('Chu kỳ báo cáo')).toBeDisabled();
  });

  it('shows an error and blocks submit when the cycle options fail to load', async () => {
    fetchCycleTypesMock.mockRejectedValueOnce(new Error('network'));
    renderForm();

    expect(
      await screen.findByText('Không tải được danh sách chu kỳ báo cáo.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Lưu doanh nghiệp/i }),
    ).toBeDisabled();
  });

  it('offers bimonthly and never the supplementary report cycle', async () => {
    renderForm();
    await waitFor(() =>
      expect(screen.getByLabelText('Chu kỳ báo cáo')).toBeEnabled(),
    );

    fireEvent.click(screen.getByLabelText('Chu kỳ báo cáo'));

    expect(
      await screen.findByRole('option', { name: /2 tháng\/lần/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Bổ sung/ })).toBeNull();
  });
});
