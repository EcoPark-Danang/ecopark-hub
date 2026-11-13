import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BusinessWorkspace } from './BusinessWorkspace';

const baseProps = {
  reportingCycle: 'Quý IV/2026',
  reportStatus: 'Chưa nộp' as const,
  draft: {
    currentStep: 'wastewater-reuse' as const,
    completedSteps: [
      'general-production',
      'environment-eco-industrial',
    ] as const,
  },
  history: [],
};

describe('BusinessWorkspace', () => {
  it('shows the current cycle and resumable report progress after onboarding', () => {
    render(<BusinessWorkspace {...baseProps} />);

    expect(screen.getAllByText('Quý IV/2026')).toHaveLength(2);
    expect(
      screen.getByText(/Đang ở bước: Nước thải & tái sử dụng/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Tiếp tục báo cáo' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao/3');
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '33',
    );
  });

  it('sends a report without progress to the step 0 setup screen', () => {
    render(
      <BusinessWorkspace
        {...baseProps}
        draft={{ currentStep: 'general-production', completedSteps: [] }}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'Tiếp tục báo cáo' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao');
  });

  it('switches the primary action when the report is ready to submit', () => {
    render(
      <BusinessWorkspace
        {...baseProps}
        draft={{
          currentStep: 'emissions',
          completedSteps: [
            'general-production',
            'environment-eco-industrial',
            'wastewater-reuse',
            'solid-waste',
            'byproduct-exchange',
          ],
        }}
        reportStatus="Sẵn sàng nộp"
      />,
    );

    expect(screen.getByRole('link', { name: 'Nộp báo cáo' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/6',
    );
  });
});
