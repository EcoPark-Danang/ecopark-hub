import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReportingPeriodOption } from '../config/reporting-periods';
import { Step0ReportSetup } from './Step0ReportSetup';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

const periods: ReportingPeriodOption[] = [
  {
    id: 'ky-2',
    name: 'Khảo sát KCN Sinh thái Kỳ 2 - Năm 2026',
    status: 'open',
    deadlineLabel: 'Hạn nộp đợt 2',
    submissionDeadline: '2026-12-31',
  },
  {
    id: 'ky-1',
    name: 'Khảo sát KCN Sinh thái Kỳ 1 - Năm 2026',
    status: 'closed',
    deadlineLabel: 'Hạn nộp đợt 1',
    submissionDeadline: '2026-06-30',
  },
];

const businesses = [
  { id: 7, name: 'Công ty Cổ phần Thép Dana-Ý', taxCode: '0400123456' },
  { id: 9, name: 'Công ty TNHH Minh Phát', taxCode: '0400999999' },
];

describe('Step0ReportSetup', () => {
  beforeEach(() => {
    push.mockClear();
  });

  it('locks the business for business accounts and starts step 1', async () => {
    const user = userEvent.setup();

    render(
      <Step0ReportSetup
        backHref="/doanh-nghiep"
        businessLocked
        businesses={[businesses[0]!]}
        now="2026-11-13T00:00:00.000Z"
        periods={periods}
      />,
    );

    const business = screen.getByRole('textbox');
    expect(business).toHaveAttribute('aria-readonly', 'true');
    expect(business).toHaveTextContent(
      'Công ty Cổ phần Thép Dana-Ý (MST: 0400123456)',
    );
    expect(screen.queryAllByRole('combobox')).toHaveLength(1);
    expect(
      screen.getByText('Hạn nộp đợt 2: 31/12/2026 (Còn 48 ngày)'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Quay lại Dashboard' }),
    ).toHaveAttribute('href', '/doanh-nghiep');

    await user.click(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    );

    expect(push).toHaveBeenCalledWith(
      '/doanh-nghiep/bao-cao/nop-bao-cao/1?businessId=7&periodId=ky-2',
    );
  });

  it('requires internal roles to pick a business from the dropdown', () => {
    render(
      <Step0ReportSetup
        backHref="/quan-tri"
        businessLocked={false}
        businesses={businesses}
        now="2026-11-13T00:00:00.000Z"
        periods={periods}
      />,
    );

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('combobox')).toHaveLength(2);
    expect(screen.getByText('Chọn doanh nghiệp')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Bắt Đầu Tạo Báo Cáo' }),
    ).toBeDisabled();
  });
});
