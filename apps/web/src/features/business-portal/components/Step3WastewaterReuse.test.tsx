import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { reportStepContext } from '../test/report-step-context';
import { Step3WastewaterReuse } from './Step3WastewaterReuse';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../api/report-steps.api', () => ({
  completeReportStep: vi.fn(),
  saveReportStepDraft: vi.fn(),
}));

describe('Step3WastewaterReuse', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allows two-decimal input on flow, allocation, capacity, and reuse fields', () => {
    const { container } = render(
      <Step3WastewaterReuse report={reportStepContext()} />,
    );

    const decimalLabels = [
      'Lưu lượng nước thải trung bình',
      'Tổng công suất hệ thống xử lý nước thải tại chỗ',
      'Lưu lượng mong muốn tái sử dụng (ước tính)',
      'Chi phí tối đa DN chấp nhận chi trả cho nước tái sử dụng',
    ];
    for (const label of decimalLabels) {
      expect(screen.getByLabelText(label)).toHaveAttribute('step', '0.01');
    }

    const processPercentageInput = container.querySelector<HTMLInputElement>(
      'input[name="processRows.0.percentage"]',
    );
    const treatmentCapacityInput = container.querySelector<HTMLInputElement>(
      'input[name="treatmentSystems.0.capacity"]',
    );
    expect(processPercentageInput).toHaveAttribute('step', '0.01');
    expect(treatmentCapacityInput).toHaveAttribute('step', '0.01');
  });
});
