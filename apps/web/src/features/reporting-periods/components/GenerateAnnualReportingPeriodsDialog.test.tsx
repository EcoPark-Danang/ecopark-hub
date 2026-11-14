import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { NewReportingPeriod } from '../types';
import { GenerateAnnualReportingPeriodsDialog } from './GenerateAnnualReportingPeriodsDialog';

function renderDialog(existingPeriodNames: string[] = []) {
  const onSubmitAction = vi.fn<(periods: NewReportingPeriod[]) => void>();
  render(
    <GenerateAnnualReportingPeriodsDialog
      open
      currentYear={2026}
      existingPeriodNames={existingPeriodNames}
      onOpenChangeAction={vi.fn()}
      onSubmitAction={onSubmitAction}
    />,
  );
  return { onSubmitAction, user: userEvent.setup() };
}

const submitButton = () =>
  screen.getByRole('button', { name: 'Tự động tạo kỳ báo cáo' });

describe('GenerateAnnualReportingPeriodsDialog', () => {
  it('previews and submits all 28 recurring periods by default', async () => {
    const { onSubmitAction, user } = renderDialog();

    expect(screen.getByText('28 kỳ báo cáo')).toBeInTheDocument();

    await user.click(submitButton());

    expect(onSubmitAction).toHaveBeenCalledTimes(1);
    expect(onSubmitAction.mock.calls[0]?.[0]).toHaveLength(28);
  });

  it('skips periods that already exist unless the option is unchecked', async () => {
    const { user } = renderDialog(['Năm 2026 - Cả năm', 'Năm 2026 - Quý 1']);

    expect(screen.getByText('26 kỳ báo cáo')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Bỏ qua nếu/ }));

    expect(screen.getByText('28 kỳ báo cáo')).toBeInTheDocument();
  });
});
