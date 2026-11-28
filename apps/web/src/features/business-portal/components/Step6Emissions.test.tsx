import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { completeReportStep, submitReport } from '../api/report-steps.api';
import type { ReportDetail } from '../schemas/report-detail';
import { reportStepContext } from '../test/report-step-context';
import { Step6Emissions } from './Step6Emissions';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../api/report-steps.api', () => ({
  completeReportStep: vi.fn(),
  saveReportStepDraft: vi.fn(),
  submitReport: vi.fn(),
}));

const completeMock = vi.mocked(completeReportStep);
const submitMock = vi.mocked(submitReport);

const NO_EMISSION_SECTION = {
  hasEmission: 'no',
  emissionSources: [],
  otherSource: '',
  totalFlow: null,
  pollutants: [],
  treatmentStatus: null,
  treatmentTechnology: '',
  treatmentEfficiency: null,
  treatmentCost: null,
  ghgStatus: null,
  ghgTotal: null,
  solutions: [],
  otherSolution: '',
  reductionPotential: null,
};

async function completeAndConfirm() {
  const user = userEvent.setup();
  completeMock.mockResolvedValue({ version: 9 } as ReportDetail);
  render(
    <Step6Emissions
      report={reportStepContext({ section: NO_EMISSION_SECTION })}
    />,
  );

  await user.click(
    screen.getByRole('button', { name: 'Hoàn tất & Nộp Báo Cáo' }),
  );
  await screen.findByRole('heading', { name: 'Báo cáo đã hoàn thành' });
  await user.click(screen.getByRole('button', { name: 'Nộp báo cáo' }));
}

describe('Step6Emissions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allows two-decimal input on treatment efficiency', () => {
    render(<Step6Emissions report={reportStepContext()} />);

    expect(screen.getByLabelText('Hiệu suất ước tính')).toHaveAttribute(
      'step',
      '0.01',
    );
  });

  it('completes the step, then asks to submit instead of navigating', async () => {
    const user = userEvent.setup();
    completeMock.mockResolvedValue({ version: 9 } as ReportDetail);
    render(
      <Step6Emissions
        report={reportStepContext({ section: NO_EMISSION_SECTION })}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Hoàn tất & Nộp Báo Cáo' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Báo cáo đã hoàn thành' }),
    ).toBeInTheDocument();
    expect(completeMock.mock.calls[0]![0]).toMatchObject({
      stepKey: 'emissions',
      data: { hasEmission: 'no', totalFlow: null, pollutants: [] },
    });
    expect(push).not.toHaveBeenCalled();
    expect(submitMock).not.toHaveBeenCalled();
    // The step is completed now, so it can no longer be saved as a draft.
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Lưu nháp' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('submits with the version returned by step completion', async () => {
    submitMock.mockResolvedValue({ version: 10 } as ReportDetail);

    await completeAndConfirm();

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith('/doanh-nghiep/bao-cao/lich-su'),
    );
    expect(submitMock).toHaveBeenCalledWith({ reportId: 77, version: 9 });
    expect(toast.success).toHaveBeenCalledWith('Đã nộp báo cáo thành công');
  });

  it('sends the user to the first unfinished step when not ready', async () => {
    submitMock.mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'REPORT_NOT_READY',
        message: 'Báo cáo chưa hoàn thành.',
        details: {
          issues: [
            { path: 'steps.solid-waste', message: 'Chưa hoàn thành.' },
            {
              path: 'steps.environment-eco-industrial',
              message: 'Chưa hoàn thành.',
            },
          ],
        },
      }),
    );

    await completeAndConfirm();

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/doanh-nghiep/bao-cao/nop-bao-cao/2?reportId=77',
      ),
    );
    expect(toast.error).toHaveBeenCalledWith(
      'Báo cáo chưa hoàn thành. Vui lòng kiểm tra lại bước 2.',
    );
  });

  it('sends the user to the step with invalid section data', async () => {
    submitMock.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu không hợp lệ.',
        details: {
          issues: [
            {
              path: 'sections.wastewater-reuse.totalFlow',
              message: 'Bắt buộc.',
            },
          ],
        },
      }),
    );

    await completeAndConfirm();

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/doanh-nghiep/bao-cao/nop-bao-cao/3?reportId=77',
      ),
    );
  });

  it('reloads the report on an edit conflict', async () => {
    submitMock.mockRejectedValue(
      new ApiError({
        status: 412,
        code: 'REPORT_EDIT_CONFLICT',
        message: 'Báo cáo đã được cập nhật bởi người khác.',
        details: { currentVersion: 11 },
      }),
    );

    await completeAndConfirm();

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('heading', { name: 'Báo cáo đã hoàn thành' }),
    ).not.toBeInTheDocument();
  });
});
