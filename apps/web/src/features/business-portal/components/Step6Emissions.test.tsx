import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { completeReportStep } from '../api/report-steps.api';
import type { ReportDetail } from '../schemas/report-detail';
import { reportStepContext } from '../test/report-step-context';
import { Step6Emissions } from './Step6Emissions';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../api/report-steps.api', () => ({
  completeReportStep: vi.fn(),
  saveReportStepDraft: vi.fn(),
}));

const completeMock = vi.mocked(completeReportStep);

describe('Step6Emissions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('completes the step, then asks to submit instead of navigating', async () => {
    const user = userEvent.setup();
    completeMock.mockResolvedValue({ version: 9 } as ReportDetail);
    render(
      <Step6Emissions
        report={reportStepContext({
          section: {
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
          },
        })}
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
    // The step is completed now, so it can no longer be saved as a draft.
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Lưu nháp' }),
      ).not.toBeInTheDocument(),
    );
  });
});
