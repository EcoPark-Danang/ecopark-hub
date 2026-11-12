import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ReportStepProgress } from './ReportStepProgress';

describe('ReportStepProgress', () => {
  it('exposes completed, current, and waiting states for the six-step flow', () => {
    render(
      <ReportStepProgress
        completedSteps={['general-production', 'environment-eco-industrial']}
        currentStep="wastewater-reuse"
      />,
    );

    expect(
      screen.getByRole('navigation', { name: 'Tiến trình biểu mẫu' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Thông tin Doanh nghiệp')).toHaveAttribute(
      'data-step-state',
      'completed',
    );
    expect(screen.getByText('Quản lý nước thải')).toHaveAttribute(
      'data-step-state',
      'current',
    );
    expect(screen.getByText('Quản lý Chất thải rắn')).toHaveAttribute(
      'data-step-state',
      'waiting',
    );
  });

  it('centers the active step inside the horizontal progress scroller', () => {
    const scrollTo = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      value: scrollTo,
    });

    render(
      <ReportStepProgress
        completedSteps={[
          'general-production',
          'environment-eco-industrial',
          'wastewater-reuse',
        ]}
        currentStep="solid-waste"
      />,
    );

    expect(
      screen.getByRole('listitem', { name: '4. Quản lý Chất thải rắn' }),
    ).toHaveAttribute('data-step-key', 'solid-waste');
    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'smooth' }),
    );
  });
});
