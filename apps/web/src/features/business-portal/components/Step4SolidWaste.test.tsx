import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { reportStepContext } from '../test/report-step-context';
import { Step4SolidWaste } from './Step4SolidWaste';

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

describe('Step4SolidWaste', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allows two-decimal input on waste volume and storage area fields while keeping equipment counts whole numbers', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Step4SolidWaste report={reportStepContext()} />,
    );

    const decimalLabels = [
      'Chất thải rắn thông thường',
      'Chất thải rắn nguy hại',
      'Phụ phẩm / CTR khác',
      'Diện tích khu vực lưu giữ',
    ];
    for (const label of decimalLabels) {
      expect(screen.getByLabelText(label)).toHaveAttribute('step', '0.01');
    }

    const addRowButtons = screen.getAllByRole('button', {
      name: '+ Thêm dòng',
    });
    await user.click(addRowButtons[0]!);
    await user.click(addRowButtons[addRowButtons.length - 1]!);
    await user.click(
      screen.getByRole('button', { name: '+ Thêm thiết bị lưu trữ khác' }),
    );

    expect(screen.getByLabelText('Nhóm Hữu cơ - khối lượng 1')).toHaveAttribute(
      'step',
      '0.01',
    );
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="hazardousRows.0.amount"]',
      ),
    ).toHaveAttribute('step', '0.01');
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="equipment.0.ordinaryCount"]',
      ),
    ).not.toHaveAttribute('step');
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="equipment.0.hazardousCount"]',
      ),
    ).not.toHaveAttribute('step');
  });
});
