import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BusinessWorkspace } from './BusinessWorkspace';

const baseProps = {
  reportingCycle: 'Quý IV/2026',
  reportStatus: 'Chưa nộp' as const,
  draft: {
    currentStep: 'energy' as const,
    completedSteps: ['general', 'materials'] as const,
  },
  history: [],
};

describe('BusinessWorkspace', () => {
  it('shows the current cycle and resumable report progress after onboarding', () => {
    render(<BusinessWorkspace {...baseProps} />);

    expect(screen.getAllByText('Quý IV/2026')).toHaveLength(2);
    expect(screen.getByText(/Đang ở bước: Năng lượng/)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Tiếp tục báo cáo' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop/nang-luong');
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '22',
    );
  });

  it('switches the primary action when the report is ready to submit', () => {
    render(
      <BusinessWorkspace
        {...baseProps}
        draft={{
          currentStep: 'review',
          completedSteps: [
            'general',
            'materials',
            'energy',
            'water',
            'wastewater',
            'emissions',
            'waste',
            'compliance',
          ],
        }}
        reportStatus="Sẵn sàng nộp"
      />,
    );

    expect(screen.getByRole('link', { name: 'Nộp báo cáo' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop/xac-nhan-va-nop',
    );
  });
});
