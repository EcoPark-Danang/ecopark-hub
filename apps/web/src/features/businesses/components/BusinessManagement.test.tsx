import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import {
  fetchBusinesses,
  sendBusinessInvitation,
  updateBusiness,
} from '../api/businesses.api';
import type { Business } from '../types';
import { BusinessManagement } from './BusinessManagement';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/quan-tri/doanh-nghiep',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/features/reporting-periods/api/report-periods.api', () => ({
  fetchReportCycleTypes: vi
    .fn()
    .mockResolvedValue([
      { id: 12, code: 'quarterly', name: 'Hàng quý', monthCount: 3 },
    ]),
}));

vi.mock('../api/businesses.api', () => ({
  fetchBusinesses: vi.fn(),
  updateBusiness: vi.fn(),
  createBusiness: vi.fn(),
  deleteBusiness: vi.fn(),
  sendBusinessInvitation: vi.fn(),
  sendBulkBusinessInvitations: vi.fn(),
}));

const fetchBusinessesMock = vi.mocked(fetchBusinesses);
const updateBusinessMock = vi.mocked(updateBusiness);

function makeBusiness(id: number, name: string): Business {
  return {
    id,
    name,
    taxCode: `04000000${id}0`,
    email: `b${id}@example.com`,
    phone: '0900000000',
    address: 'Đà Nẵng',
    zoneId: 1,
    zoneName: 'KCN Hòa Khánh',
    operatingStatus: 'active',
    isFdi: false,
    reportCycleTypeId: 12,
    reportCycleLockedYear: null,
    invitationStatus: 'uninvited',
    createdAt: '2026-11-09T00:00:00.000Z',
  };
}

describe('BusinessManagement cycle lock error', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchBusinessesMock.mockResolvedValue({
      items: [
        makeBusiness(1, 'Công ty Alpha'),
        makeBusiness(2, 'Công ty Beta'),
      ],
      total: 2,
      stats: { total: 2, uninvited: 2, pending: 0, activated: 0, disabled: 0 },
    } as Awaited<ReturnType<typeof fetchBusinesses>>);
  });

  async function openEdit(name: string) {
    fireEvent.click(await screen.findByText(name));
    fireEvent.click(await screen.findByRole('button', { name: 'Chỉnh sửa' }));
    await screen.findByText(`Cập nhật thông tin quản lý của ${name}.`);
  }

  it('does not leak a 409 lock error into the next edit dialog', async () => {
    updateBusinessMock.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'CYCLE_LOCKED_FOR_YEAR',
        message: 'locked',
        details: { year: 2026, changeAllowedFrom: '2027-01-01' },
      }),
    );
    render(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: {
              queries: { retry: false },
              mutations: { retry: false },
            },
          })
        }
      >
        <BusinessManagement role="admin" />
      </QueryClientProvider>,
    );

    await openEdit('Công ty Alpha');
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(
      await screen.findByText(
        'Chu kỳ báo cáo năm 2026 đã cố định, có thể đổi từ 01/01/2027',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Hủy bỏ' }));
    await waitFor(() =>
      expect(screen.queryByText(/Cập nhật thông tin quản lý/)).toBeNull(),
    );

    await openEdit('Công ty Beta');
    expect(screen.queryByText(/đã cố định/)).not.toBeInTheDocument();
  });
});

describe('BusinessManagement invitation error', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchBusinessesMock.mockResolvedValue({
      items: [
        { ...makeBusiness(1, 'Công ty Alpha'), email: null },
        { ...makeBusiness(2, 'Công ty Beta'), email: null },
      ],
      total: 2,
      stats: { total: 2, uninvited: 2, pending: 0, activated: 0, disabled: 0 },
    } as Awaited<ReturnType<typeof fetchBusinesses>>);
    updateBusinessMock.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'invalid',
        details: { issues: [{ path: 'email', message: 'Email bị từ chối.' }] },
      }),
    );
  });

  function renderManagement() {
    render(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: {
              queries: { retry: false },
              mutations: { retry: false },
            },
          })
        }
      >
        <BusinessManagement role="admin" />
      </QueryClientProvider>,
    );
  }

  it('saves the email before sending the invitation', async () => {
    updateBusinessMock.mockResolvedValue(
      {} as Awaited<ReturnType<typeof updateBusiness>>,
    );
    vi.mocked(sendBusinessInvitation).mockResolvedValue(
      {} as Awaited<ReturnType<typeof sendBusinessInvitation>>,
    );
    renderManagement();

    const [firstInvite] = await screen.findAllByRole('button', {
      name: /Gửi thư mời/,
    });
    fireEvent.click(firstInvite!);
    fireEvent.change(screen.getByLabelText('Email nhận thư kích hoạt'), {
      target: { value: 'a@x.vn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gửi email/ }));

    await waitFor(() => expect(sendBusinessInvitation).toHaveBeenCalledWith(1));
    expect(updateBusinessMock).toHaveBeenCalledWith(1, { email: 'a@x.vn' });
    expect(updateBusinessMock.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(sendBusinessInvitation).mock.invocationCallOrder[0]!,
    );
  });

  it('does not carry an invitation error into the next business', async () => {
    renderManagement();

    const [firstInvite, secondInvite] = await screen.findAllByRole('button', {
      name: /Gửi thư mời/,
    });
    fireEvent.click(firstInvite!);
    fireEvent.change(screen.getByLabelText('Email nhận thư kích hoạt'), {
      target: { value: 'a@x.vn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gửi email/ }));
    expect(await screen.findByText('Email bị từ chối.')).toBeInTheDocument();
    expect(updateBusinessMock).toHaveBeenCalledWith(1, { email: 'a@x.vn' });
    expect(sendBusinessInvitation).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Hủy bỏ' }));
    await waitFor(() =>
      expect(screen.queryByLabelText('Email nhận thư kích hoạt')).toBeNull(),
    );

    fireEvent.click(secondInvite!);
    expect(
      await screen.findByLabelText('Email nhận thư kích hoạt'),
    ).toHaveValue('');
    expect(screen.queryByText('Email bị từ chối.')).toBeNull();
  });
});
