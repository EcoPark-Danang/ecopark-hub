import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { REPORT_HISTORY_HREF, reportStepHref } from '../report-form-helpers';
import { ReportDevAutofillBar } from './ReportDevAutofillBar';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockRunDevAutofill = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}));

vi.mock('./report-dev-autofill-runner', () => ({
  runDevAutofill: (...args: unknown[]) => mockRunDevAutofill(...args),
}));

describe('ReportDevAutofillBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders nothing when dev autofill is disabled', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', '');

    const { container } = render(
      <ReportDevAutofillBar
        onFillCurrentStep={vi.fn()}
        reportId={12}
        stepKey="general-production"
        version={1}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('fills only the current step locally when clicking Điền mẫu bước này', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', 'true');
    const user = userEvent.setup();
    const onFillCurrentStep = vi.fn();

    render(
      <ReportDevAutofillBar
        onFillCurrentStep={onFillCurrentStep}
        reportId={12}
        stepKey="general-production"
        version={1}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: /Điền mẫu bước này/i }),
    );

    expect(onFillCurrentStep).toHaveBeenCalledTimes(1);
    expect(mockRunDevAutofill).not.toHaveBeenCalled();
  });

  it('runs to-step-6 and navigates to step 6 on steps 1..5', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', 'true');
    mockRunDevAutofill.mockResolvedValueOnce({ version: 7, submitted: false });
    const user = userEvent.setup();

    render(
      <ReportDevAutofillBar
        onFillCurrentStep={vi.fn()}
        reportId={12}
        stepKey="solid-waste"
        version={4}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: /Điền hết → Bước 6/i }),
    );

    await waitFor(() => {
      expect(mockRunDevAutofill).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId: 12,
          currentStep: 'solid-waste',
          version: 4,
          mode: 'to-step-6',
        }),
      );
      expect(mockPush).toHaveBeenCalledWith(reportStepHref('emissions', 12));
    });
  });

  it('hides to-step-6 on step 6 and submits directly when clicking Điền hết & Nộp luôn', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', 'true');
    mockRunDevAutofill.mockResolvedValueOnce({ version: 9, submitted: true });
    const user = userEvent.setup();

    render(
      <ReportDevAutofillBar
        onFillCurrentStep={vi.fn()}
        reportId={12}
        stepKey="emissions"
        version={7}
      />,
    );

    expect(
      screen.queryByRole('button', { name: /Điền hết → Bước 6/i }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Điền hết & Nộp luôn/i }),
    );

    await waitFor(() => {
      expect(mockRunDevAutofill).toHaveBeenCalledWith(
        expect.objectContaining({
          reportId: 12,
          currentStep: 'emissions',
          version: 7,
          mode: 'submit',
        }),
      );
      expect(mockPush).toHaveBeenCalledWith(REPORT_HISTORY_HREF);
    });
  });
});
