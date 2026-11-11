import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ReportStepProgress } from './ReportStepProgress';

describe('ReportStepProgress', () => {
  it('exposes completed, current, and waiting states for the nine-step flow', () => {
    render(
      <ReportStepProgress
        completedSteps={['general', 'materials']}
        currentStep="energy"
      />,
    );

    expect(
      screen.getByRole('navigation', { name: 'Tiến trình biểu mẫu' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Thông tin chung DN')).toHaveAttribute(
      'data-step-state',
      'completed',
    );
    expect(screen.getByText('Quản lý MT')).toHaveAttribute(
      'data-step-state',
      'current',
    );
    expect(screen.getByText('Mô hình KCN sinh thái')).toHaveAttribute(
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
        completedSteps={['general', 'materials', 'energy', 'water']}
        currentStep="wastewater"
      />,
    );

    expect(
      screen.getByRole('listitem', { name: '5. Quản lý nước thải' }),
    ).toHaveAttribute('data-step-key', 'wastewater');
    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'smooth' }),
    );
  });
});
