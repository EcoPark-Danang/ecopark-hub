import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildReportPeriod } from '../test/report-period';
import { ReportingPeriodManagement } from './ReportingPeriodManagement';

const mocks = vi.hoisted(() => ({
  useReportPeriods: vi.fn(),
  useReportPeriodStats: vi.fn(),
  unarchive: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useReportPeriods', () => ({
  useReportPeriods: mocks.useReportPeriods,
  useReportPeriodStats: mocks.useReportPeriodStats,
  useReportPeriodMutations: () => ({
    create: { mutateAsync: vi.fn(), isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
    generate: {
      mutateAsync: () => Promise.resolve({ created: [], planned: [] }),
      isPending: false,
    },
    archive: { mutateAsync: vi.fn(), isPending: false },
    unarchive: { mutateAsync: mocks.unarchive, isPending: false },
    remove: { mutateAsync: vi.fn(), isPending: false },
  }),
}));

function listResult(items = [buildReportPeriod()]) {
  return {
    data: {
      items,
      pagination: {
        type: 'offset',
        page: 1,
        limit: 10,
        total: items.length,
        totalPages: 1,
      },
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  };
}

const ROW_MENU = 'Thao tác khác cho Năm 2026 - Quý 1';

beforeEach(() => {
  mocks.useReportPeriods.mockReset();
  mocks.unarchive.mockReset();
  mocks.useReportPeriods.mockReturnValue(listResult());
  mocks.useReportPeriodStats.mockReturnValue({
    data: {
      open: 8,
      upcoming: 1,
      closed: 3,
      configurationRequired: 0,
      archived: 2,
      closedThisYear: 24,
    },
  });
});

describe('ReportingPeriodManagement', () => {
  it('renders rows from the API and the two KPI cards', () => {
    render(<ReportingPeriodManagement />);

    expect(screen.getByText('Năm 2026 - Quý 1')).toBeInTheDocument();
    expect(screen.getAllByText('31/03/2026')).toHaveLength(2);
    expect(screen.getByText('Kỳ báo cáo đang mở')).toBeInTheDocument();
    expect(
      screen.getByText('Kỳ báo cáo đã hoàn thành năm nay'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Thời gian tiếp nhận trung bình'),
    ).not.toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
  });

  it('sends the status filter and debounced search to the API', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(screen.getByRole('radio', { name: 'Đã lưu trữ' }));
    await waitFor(() =>
      expect(mocks.useReportPeriods).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'archived', page: 1 }),
      ),
    );

    await user.click(screen.getByRole('radio', { name: 'Tất cả' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Tìm kiếm kỳ báo cáo' }),
      'quý',
    );
    await waitFor(() =>
      expect(mocks.useReportPeriods).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'quý', status: undefined }),
      ),
    );
  });

  it('disables row actions when permissions are false', async () => {
    mocks.useReportPeriods.mockReturnValue(
      listResult([
        buildReportPeriod({
          permissions: {
            canEditSchedule: false,
            canDelete: false,
            canArchive: false,
            canUnarchive: false,
          },
        }),
      ]),
    );
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    expect(
      screen.getByRole('button', { name: 'Chỉnh sửa Năm 2026 - Quý 1' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: ROW_MENU }));
    expect(screen.getByRole('menuitem', { name: 'Lưu trữ' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('menuitem', { name: 'Xóa' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('offers unarchive for archived periods', async () => {
    mocks.unarchive.mockResolvedValue(buildReportPeriod());
    mocks.useReportPeriods.mockReturnValue(
      listResult([
        buildReportPeriod({
          status: 'archived',
          permissions: {
            canEditSchedule: false,
            canDelete: true,
            canArchive: false,
            canUnarchive: true,
          },
        }),
      ]),
    );
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(screen.getByRole('button', { name: ROW_MENU }));
    await user.click(screen.getByRole('menuitem', { name: 'Bỏ lưu trữ' }));

    expect(mocks.unarchive).toHaveBeenCalledWith(12);
  });

  it('opens the annual creation dialog', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(
      screen.getByRole('button', { name: 'Tạo Kỳ Báo Cáo Theo Năm' }),
    );
    expect(
      within(screen.getByRole('dialog')).getByText('Tự Động Tạo Kỳ Báo Cáo'),
    ).toBeInTheDocument();
  });

  it('opens the edit dialog from the row action', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(
      screen.getByRole('button', { name: 'Chỉnh sửa Năm 2026 - Quý 1' }),
    );
    expect(
      within(screen.getByRole('dialog')).getByText('Chỉnh Sửa Kỳ Báo Cáo'),
    ).toBeInTheDocument();
  });
});
