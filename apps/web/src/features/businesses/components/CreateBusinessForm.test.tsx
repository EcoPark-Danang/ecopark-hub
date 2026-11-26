import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createBusiness } from '../api/businesses.api';
import { REPORT_CYCLE_OPTIONS } from '../constants';
import { CreateBusinessForm } from './CreateBusinessForm';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('../api/businesses.api', () => ({
  createBusiness: vi.fn(),
}));

const createBusinessMock = vi.mocked(createBusiness);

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

  it('never offers the supplementary report cycle', () => {
    const labels = REPORT_CYCLE_OPTIONS.map((option) => option.name);

    expect(labels.join(' ')).not.toMatch(/Bổ sung/);
  });
});
