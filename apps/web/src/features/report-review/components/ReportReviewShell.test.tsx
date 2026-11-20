import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import { ReportReviewShell } from './ReportReviewShell';

const navigation = vi.hoisted(() => ({ segment: '1' as string | null }));

vi.mock('next/navigation', () => ({
  useSelectedLayoutSegment: () => navigation.segment,
}));

const toastInfo = vi.hoisted(() => vi.fn());

vi.mock('sonner', () => ({ toast: { info: toastInfo } }));

function renderShell() {
  return render(
    <ReportReviewShell detail={createSampleReportReview(148)}>
      <p>Nội dung bước</p>
    </ReportReviewShell>,
  );
}

describe('ReportReviewShell', () => {
  beforeEach(() => {
    navigation.segment = '1';
    toastInfo.mockClear();
  });

  it('renders the header, the active step and its content', () => {
    renderShell();

    expect(
      screen.getByRole('heading', { name: 'Thẩm định báo cáo môi trường' }),
    ).toBeInTheDocument();
    expect(screen.getByText('BC-2026-Q4-0148')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: 'Thông tin chung Doanh nghiệp & Hoạt động Sản xuất - Năng lượng',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cập nhật lần cuối: 08/11/2026'),
    ).toBeInTheDocument();
    expect(screen.getByText('Nội dung bước')).toBeInTheDocument();

    const stepper = screen.getByRole('navigation', {
      name: 'Các bước thẩm định',
    });
    const current = within(stepper).getByRole('link', { current: 'step' });

    expect(current).toHaveAttribute('href', '/bao-cao/duyet/148/1');
    expect(current).toHaveTextContent('Đang xem');
    expect(within(stepper).getAllByText(/vượt ngưỡng/)).toHaveLength(2);
    expect(screen.getByText(/Đã xem/, { selector: 'p' })).toHaveTextContent(
      'Đã xem 1/6 bước',
    );
  });

  it('tracks visited steps across navigation', () => {
    const { rerender } = renderShell();

    navigation.segment = '3';
    rerender(
      <ReportReviewShell detail={createSampleReportReview(148)}>
        <p>Nội dung bước</p>
      </ReportReviewShell>,
    );

    const stepper = screen.getByRole('navigation', {
      name: 'Các bước thẩm định',
    });

    expect(
      within(stepper).getByRole('link', { name: /TT chung & Sản xuất/ }),
    ).toHaveTextContent('Đã xem');
    expect(screen.getByText(/Đã xem/, { selector: 'p' })).toHaveTextContent(
      'Đã xem 2/6 bước',
    );
    for (const link of screen.getAllByRole('link', { name: 'Bước trước' })) {
      expect(link).toHaveAttribute('href', '/bao-cao/duyet/148/2');
    }
  });

  it('adds and removes step notes', async () => {
    const user = userEvent.setup();

    renderShell();

    expect(screen.getByText('1 ghi chú')).toBeInTheDocument();

    await user.type(
      screen.getByRole('textbox', { name: 'Nội dung ghi chú cho bước này' }),
      'Bổ sung hoá đơn nước',
    );
    await user.click(screen.getByRole('button', { name: 'Thêm ghi chú' }));

    expect(screen.getByText('Bổ sung hoá đơn nước')).toBeInTheDocument();
    expect(screen.getByText('2 ghi chú')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Xóa ghi chú: Bổ sung hoá đơn nước' }),
    );

    expect(screen.queryByText('Bổ sung hoá đơn nước')).not.toBeInTheDocument();
    expect(screen.getByText('1 ghi chú')).toBeInTheDocument();
  });

  it('opens the conclusion drawer with the exceedance summary', async () => {
    const user = userEvent.setup();

    renderShell();

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );

    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });

    expect(within(drawer).getByRole('alert')).toHaveTextContent(
      'Hệ thống phát hiện 3 chỉ số vượt ngưỡng:',
    );
    expect(
      within(drawer).getByRole('radio', { name: /Yêu cầu bổ sung/ }),
    ).toBeChecked();

    await user.type(
      within(drawer).getByRole('textbox', { name: 'Ý kiến thẩm định' }),
      'Đề nghị giải trình',
    );

    expect(within(drawer).getByText('18/500')).toBeInTheDocument();

    await user.click(
      within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
    );

    expect(toastInfo).toHaveBeenCalledOnce();
  });
});
