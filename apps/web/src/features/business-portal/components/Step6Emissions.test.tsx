import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { REPORT_STEP_KEYS } from '@ecopark-hub/api-contract';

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

const WITH_EMISSION_SECTION = {
  hasEmission: 'yes',
  emissionSources: ['boiler'],
  otherSource: '',
  totalFlow: 1200,
  pollutants: [{ parameter: 'SO2', concentration: 45 }],
  treatmentStatus: 'direct',
  treatmentTechnology: '',
  treatmentEfficiency: null,
  treatmentCost: null,
  ghgStatus: 'no',
  ghgTotal: null,
  solutions: ['none'],
  otherSolution: '',
  reductionPotential: null,
};

async function completeAndConfirm() {
  const user = userEvent.setup();
  completeMock.mockResolvedValue({
    version: 9,
    completedSteps: [...REPORT_STEP_KEYS],
  } as ReportDetail);
  render(
    <Step6Emissions
      report={reportStepContext({ section: NO_EMISSION_SECTION })}
    />,
  );

  await user.click(
    screen.getByRole('button', { name: 'Hoàn tất & Nộp báo cáo' }),
  );
  const dialog = await screen.findByRole('dialog');
  await user.click(within(dialog).getByRole('button', { name: 'Nộp báo cáo' }));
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

  it('completes the step, updates progress, and asks to submit instead of navigating', async () => {
    const user = userEvent.setup();
    completeMock.mockResolvedValue({
      version: 9,
      completedSteps: [...REPORT_STEP_KEYS],
    } as ReportDetail);
    render(
      <Step6Emissions
        report={reportStepContext({ section: NO_EMISSION_SECTION })}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Hoàn tất & Nộp báo cáo' }),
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
    // The step is completed now, so draft saving disappears and the progress
    // bar reflects completion immediately.
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Lưu nháp' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      document.querySelector(
        '[data-step-key="emissions"] [data-step-state="completed"]',
      ),
    ).toBeInTheDocument();
  });

  it('opens the submit dialog directly without re-completing after cancelling', async () => {
    const user = userEvent.setup();
    completeMock.mockResolvedValue({
      version: 9,
      completedSteps: [...REPORT_STEP_KEYS],
    } as ReportDetail);
    submitMock.mockResolvedValue({ version: 10 } as ReportDetail);

    render(
      <Step6Emissions
        report={reportStepContext({ section: NO_EMISSION_SECTION })}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Hoàn tất & Nộp báo cáo' }),
    );
    const firstDialog = await screen.findByRole('dialog');
    await user.click(
      within(firstDialog).getByRole('button', { name: 'Để sau' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText(/Báo cáo đã hoàn thành đủ 6 bước và sẵn sàng nộp/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nộp báo cáo' }));
    const secondDialog = await screen.findByRole('dialog');
    expect(completeMock).toHaveBeenCalledTimes(1);

    await user.click(
      within(secondDialog).getByRole('button', { name: 'Nộp báo cáo' }),
    );

    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith({ reportId: 77, version: 9 }),
    );
  });

  it('re-saves via complete before opening submit dialog when a completed step is edited', async () => {
    const user = userEvent.setup();
    completeMock.mockResolvedValue({
      version: 10,
      completedSteps: [...REPORT_STEP_KEYS],
    } as ReportDetail);
    submitMock.mockResolvedValue({ version: 11 } as ReportDetail);

    render(
      <Step6Emissions
        report={reportStepContext({
          version: 9,
          stepStatus: 'completed',
          completedSteps: [...REPORT_STEP_KEYS],
          section: WITH_EMISSION_SECTION,
        })}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Nộp báo cáo' }),
    ).toBeInTheDocument();

    // Edit via radio (form.setValue with shouldDirty: true).
    await user.click(screen.getByLabelText('Không phát sinh'));

    expect(
      screen.getByText(/Bạn có thay đổi chưa lưu ở bước 6/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lưu & Nộp báo cáo' }));

    const dialog = await screen.findByRole('dialog');
    expect(completeMock).toHaveBeenCalledOnce();
    expect(completeMock.mock.calls[0]![0]).toMatchObject({
      reportId: 77,
      stepKey: 'emissions',
      version: 9,
      data: { hasEmission: 'no', totalFlow: null, pollutants: [] },
    });

    await user.click(
      within(dialog).getByRole('button', { name: 'Nộp báo cáo' }),
    );

    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith({ reportId: 77, version: 10 }),
    );
  });

  it('submits a pre-completed step directly with the loaded report version', async () => {
    const user = userEvent.setup();
    submitMock.mockResolvedValue({ version: 9 } as ReportDetail);

    render(
      <Step6Emissions
        report={reportStepContext({
          version: 8,
          stepStatus: 'completed',
          completedSteps: [...REPORT_STEP_KEYS],
          section: NO_EMISSION_SECTION,
        })}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Nộp báo cáo' }));
    const dialog = await screen.findByRole('dialog');
    expect(completeMock).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole('button', { name: 'Nộp báo cáo' }),
    );

    await waitFor(() =>
      expect(submitMock).toHaveBeenCalledWith({ reportId: 77, version: 8 }),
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
