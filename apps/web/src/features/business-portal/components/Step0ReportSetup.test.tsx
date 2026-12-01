import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { createReportDraft, fetchReportSetup } from '../api/report-setup.api';
import type { ReportSetupPeriod, ReportSummary } from '../schemas/report-setup';
import { Step0ReportSetup } from './Step0ReportSetup';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('../api/report-setup.api', () => ({
  createReportDraft: vi.fn(),
  fetchReportSetup: vi.fn(),
}));

const createReportDraftMock = vi.mocked(createReportDraft);
const fetchReportSetupMock = vi.mocked(fetchReportSetup);

const openPeriod: ReportSetupPeriod = {
  id: 202,
  name: 'Khảo sát KCN Sinh thái Kỳ 2 - Năm 2026',
  cycleType: 'biannual',
  startDate: '2026-07-01',
  endDate: '2026-12-31',
  submissionDeadline: '2026-12-31T16:59:59.000Z',
  status: 'open',
  archivedAt: null,
  report: null,
};

const closedPeriod: ReportSetupPeriod = {
  ...openPeriod,
  id: 201,
  name: 'Khảo sát KCN Sinh thái Kỳ 1 - Năm 2026',
  startDate: '2026-01-01',
  endDate: '2026-06-30',
  submissionDeadline: '2026-06-30T16:59:59.000Z',
  status: 'closed',
};

const businesses = [
  { id: 7, name: 'Công ty Cổ phần Thép Dana-Ý', taxCode: '0400123456' },
  { id: 9, name: 'Công ty TNHH Minh Phát', taxCode: '0400999999' },
];

const NOW = '2026-11-13T03:00:00.000Z';

describe('Step0ReportSetup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('locks the business for business accounts and creates the draft', async () => {
    const user = userEvent.setup();
    createReportDraftMock.mockResolvedValue({
      id: 501,
      status: 'draft',
      version: 1,
      currentStep: 'general-production',
      completedSteps: [],
    });

    render(
      <Step0ReportSetup
        key="business-a"
        backHref="/doanh-nghiep"
        businessLocked
        businesses={[businesses[0]!]}
        initialPeriods={[openPeriod, closedPeriod]}
        now={NOW}
      />,
    );

    const business = screen.getByRole('textbox');
    expect(business).toHaveAttribute('aria-readonly', 'true');
    expect(business).toHaveTextContent(
      'Công ty Cổ phần Thép Dana-Ý (MST: 0400123456)',
    );
    expect(screen.queryAllByRole('combobox')).toHaveLength(1);
    expect(
      screen.getByText('Hạn nộp: 31/12/2026 (Còn 48 ngày)'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Quay lại Dashboard' }),
    ).toHaveAttribute('href', '/doanh-nghiep');

    await user.click(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    );

    expect(createReportDraftMock).toHaveBeenCalledWith({
      periodId: 202,
    });
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/doanh-nghiep/bao-cao/nop-bao-cao/1?reportId=501',
      ),
    );
  });

  it('reconciles the locked business and period when server props change', async () => {
    const user = userEvent.setup();
    createReportDraftMock.mockResolvedValue({
      id: 502,
      status: 'draft',
      version: 1,
      currentStep: 'general-production',
      completedSteps: [],
    });

    const { rerender } = render(
      <Step0ReportSetup
        key="business-a"
        backHref="/doanh-nghiep"
        businessLocked
        businesses={[businesses[0]!]}
        initialPeriods={[openPeriod]}
        now={NOW}
      />,
    );

    rerender(
      <Step0ReportSetup
        key="business-b"
        backHref="/doanh-nghiep"
        businessLocked
        businesses={[businesses[1]!]}
        initialPeriods={[{ ...openPeriod, id: 303, name: 'Kỳ mới' }]}
        now={NOW}
      />,
    );

    expect(screen.getByRole('textbox')).toHaveTextContent(
      'Công ty TNHH Minh Phát (MST: 0400999999)',
    );
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Kỳ Báo cáo' }),
      ).toHaveTextContent('Kỳ mới'),
    );

    await user.click(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    );

    expect(createReportDraftMock).toHaveBeenCalledWith({ periodId: 303 });
  });

  it('resumes an existing draft at its current step', async () => {
    const user = userEvent.setup();
    const report: ReportSummary = {
      id: 77,
      status: 'draft',
      version: 4,
      currentStep: 'wastewater-reuse',
      completedSteps: ['general-production', 'environment-eco-industrial'],
    };
    createReportDraftMock.mockResolvedValue(report);

    render(
      <Step0ReportSetup
        backHref="/doanh-nghiep"
        businessLocked
        businesses={[businesses[0]!]}
        initialPeriods={[{ ...openPeriod, report }]}
        now={NOW}
      />,
    );

    expect(
      screen.getByText(
        'Đã có báo cáo nháp cho kỳ này (đã hoàn thành 2/6 bước). Bấm để tiếp tục.',
      ),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    );

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/doanh-nghiep/bao-cao/nop-bao-cao/3?reportId=77',
      ),
    );
  });

  it('shows the server error when the draft cannot be created', async () => {
    const user = userEvent.setup();
    createReportDraftMock.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'PERIOD_NOT_ELIGIBLE',
        message: 'Kỳ báo cáo không hợp lệ.',
      }),
    );

    render(
      <Step0ReportSetup
        backHref="/doanh-nghiep"
        businessLocked
        businesses={[businesses[0]!]}
        initialPeriods={[openPeriod]}
        now={NOW}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('requires internal roles to pick a business before loading periods', () => {
    render(
      <Step0ReportSetup
        backHref="/quan-tri"
        businessLocked={false}
        businesses={businesses}
        initialPeriods={[]}
        now={NOW}
      />,
    );

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('combobox')).toHaveLength(2);
    expect(screen.getByText('Chọn doanh nghiệp')).toBeInTheDocument();
    expect(screen.getByText('Chọn doanh nghiệp trước')).toBeInTheDocument();
    expect(fetchReportSetupMock).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    ).toBeDisabled();
  });

  it('loads the periods of the business picked by staff', async () => {
    const user = userEvent.setup();
    fetchReportSetupMock.mockResolvedValue({
      businesses: [businesses[1]!],
      periods: [closedPeriod],
    });

    render(
      <Step0ReportSetup
        backHref="/quan-tri"
        businessLocked={false}
        businesses={businesses}
        initialPeriods={[]}
        now={NOW}
      />,
    );

    await user.click(screen.getByLabelText('Doanh nghiệp'));
    await user.click(
      screen.getByRole('option', { name: /Công ty TNHH Minh Phát/ }),
    );

    expect(fetchReportSetupMock).toHaveBeenCalledWith(9);
    // Staff may report on an earlier closed period.
    expect(
      await screen.findByText('Hạn nộp: 30/06/2026 (Đã quá hạn)'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    ).toBeEnabled();
  });
});
