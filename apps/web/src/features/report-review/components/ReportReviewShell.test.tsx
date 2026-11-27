import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import { ReportReviewShell } from './ReportReviewShell';
import { ReviewStepContent } from './ReviewStepContent';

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
    expect(within(stepper).queryByText(/vượt ngưỡng/)).toBeNull();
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

  it('opens the conclusion drawer with the notes summary', async () => {
    const user = userEvent.setup();

    renderShell();

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );

    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });

    expect(within(drawer).queryByRole('alert')).toBeNull();
    expect(
      within(drawer).getByRole('radio', { name: /Yêu cầu bổ sung/ }),
    ).not.toBeChecked();

    const comment = within(drawer).getByRole('textbox', {
      name: 'Ý kiến thẩm định',
    });

    await user.clear(comment);
    await user.type(comment, 'Đề nghị giải trình');

    expect(within(drawer).getByText(/^18\/\d+$/)).toBeInTheDocument();

    await user.click(
      within(drawer).getByRole('radio', { name: /Yêu cầu bổ sung/ }),
    );
    await user.click(
      within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
    );

    expect(toastInfo).toHaveBeenCalledOnce();
  });

  it('lists numbered steps without the word Bước in the conclusion summary', async () => {
    const user = userEvent.setup();

    renderShell();

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );

    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });

    expect(
      within(drawer)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      '1. TT chung & Sản xuất',
      '2. Quản lý MT & KCN Sinh thái',
      '3. Nước thải & Tái sử dụng',
      '4. Quản lý & Xử lý CTR',
      '5. Trao đổi CTR & Phế phẩm',
      '6. Khí thải',
    ]);
  });

  describe('conclusion comment', () => {
    const SAMPLE_NOTE =
      '- Đề nghị bổ sung hoá đơn điện mặt trời để đối chiếu 12.000 kWh.';
    const DIVIDER = '---';
    const STEP_1 = `[TT chung & Sản xuất]\n${SAMPLE_NOTE}`;

    async function openComment(user: ReturnType<typeof userEvent.setup>) {
      await user.click(
        screen.getByRole('button', { name: 'Kết luận thẩm định' }),
      );

      return screen.findByRole<HTMLTextAreaElement>('textbox', {
        name: 'Ý kiến thẩm định',
      });
    }

    it('is prefilled with the step notes when the drawer opens', async () => {
      const user = userEvent.setup();

      renderShell();

      expect(await openComment(user)).toHaveValue(
        `${STEP_1}\n\n${DIVIDER}\n\n`,
      );
    });

    it('picks up notes from other steps on reopen and keeps typed text', async () => {
      const user = userEvent.setup();
      const { rerender } = renderShell();

      await user.type(await openComment(user), 'Nhận xét chung');
      await user.keyboard('{Escape}');

      navigation.segment = '6';
      rerender(
        <ReportReviewShell detail={createSampleReportReview(148)}>
          <p>Nội dung bước</p>
        </ReportReviewShell>,
      );
      await user.type(
        screen.getByRole('textbox', { name: 'Nội dung ghi chú cho bước này' }),
        'Thiếu quan trắc{Enter}',
      );

      expect(await openComment(user)).toHaveValue(
        `${STEP_1}\n\n[Khí thải]\n- Thiếu quan trắc\n\n${DIVIDER}\n\nNhận xét chung`,
      );
    });

    it('drops deleted notes on reopen and keeps typed text', async () => {
      const user = userEvent.setup();

      renderShell();

      await user.type(await openComment(user), 'Nhận xét chung');
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: /^Xóa ghi chú/ }));

      expect(await openComment(user)).toHaveValue('Nhận xét chung');
    });

    it('does not restore a summary the officer cleared', async () => {
      const user = userEvent.setup();

      renderShell();

      await user.clear(await openComment(user));
      await user.keyboard('{Escape}');

      expect(await openComment(user)).toHaveValue('');
    });

    it('keeps 500 characters for typing on top of the summary', async () => {
      const user = userEvent.setup();

      renderShell();

      const comment = await openComment(user);

      expect(comment.value).toContain(SAMPLE_NOTE);
      expect(comment.maxLength).toBe(comment.value.length + 500);
    });
  });

  describe('report status', () => {
    it('renders step content from the loaded detail', () => {
      render(
        <ReportReviewShell detail={createSampleReportReview(148)}>
          <ReviewStepContent stepKey="general-production" />
        </ReportReviewShell>,
      );

      expect(screen.getAllByText('Nguyễn Văn An').length).toBeGreaterThan(0);
    });

    it('shows a reviewed report read-only', () => {
      render(
        <ReportReviewShell
          detail={{ ...createSampleReportReview(148), status: 'approved' }}
        >
          <p>Nội dung bước</p>
        </ReportReviewShell>,
      );

      expect(
        screen.queryByRole('button', { name: 'Kết luận thẩm định' }),
      ).toBeNull();
      expect(screen.getByText('Báo cáo đã được thẩm định')).toBeInTheDocument();
      expect(
        screen.getByText(
          'Đề nghị bổ sung hoá đơn điện mặt trời để đối chiếu 12.000 kWh.',
        ),
      ).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Xóa ghi chú/ })).toBeNull();
      expect(
        screen.queryByRole('textbox', {
          name: 'Nội dung ghi chú cho bước này',
        }),
      ).toBeNull();
    });
  });
});
