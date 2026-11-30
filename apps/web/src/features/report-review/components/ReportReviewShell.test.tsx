import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { submitReportReview } from '../api/report-review.api';
import { createSampleReportReview } from '../data/sample-report-review';
import type { ReportReviewDetail } from '../types';
import { ReportReviewShell } from './ReportReviewShell';
import { ReviewStepContent } from './ReviewStepContent';

const navigation = vi.hoisted(() => ({
  segment: '1' as string | null,
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: navigation.refresh }),
  useSelectedLayoutSegment: () => navigation.segment,
}));

const toastMocks = vi.hoisted(() => ({
  info: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: toastMocks }));

vi.mock('../api/report-review.api', () => ({
  submitReportReview: vi.fn(),
}));

const submitReportReviewMock = vi.mocked(submitReportReview);

function renderShell(overrides: Partial<ReportReviewDetail> = {}) {
  return render(
    <ReportReviewShell
      detail={{ ...createSampleReportReview(148), ...overrides }}
    >
      <p>Nội dung bước</p>
    </ReportReviewShell>,
  );
}

describe('ReportReviewShell', () => {
  beforeEach(() => {
    navigation.segment = '1';
    navigation.refresh.mockClear();
    toastMocks.info.mockClear();
    toastMocks.success.mockClear();
    toastMocks.error.mockClear();
    submitReportReviewMock.mockReset();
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

  it('renders only approve and request-revision options without save draft', async () => {
    const user = userEvent.setup();

    renderShell();

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );

    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });

    expect(within(drawer).queryByRole('alert')).toBeNull();
    expect(within(drawer).getAllByRole('radio')).toHaveLength(2);
    expect(
      within(drawer).getByRole('radio', { name: /Đạt – Hoàn thành/ }),
    ).not.toBeChecked();
    expect(
      within(drawer).getByRole('radio', { name: /Yêu cầu bổ sung/ }),
    ).not.toBeChecked();
    expect(
      within(drawer).queryByRole('radio', { name: /Không đạt/ }),
    ).toBeNull();
    expect(
      within(drawer).queryByRole('button', { name: /Lưu nháp/ }),
    ).toBeNull();
  });

  it('submits a rejection with a required comment and switches to read-only', async () => {
    const user = userEvent.setup();
    const reviewed: ReportReviewDetail = {
      ...createSampleReportReview(148),
      status: 'rejected',
      statusLabel: 'Yêu cầu bổ sung',
      version: 2,
      stepNotes: {},
      reviewComment: 'Đề nghị giải trình',
    };
    submitReportReviewMock.mockResolvedValue(reviewed);

    renderShell();

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );

    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });
    const comment = within(drawer).getByRole('textbox', {
      name: 'Ý kiến thẩm định',
    });
    const submitButton = within(drawer).getByRole('button', {
      name: /Gửi kết luận/,
    });

    await user.click(
      within(drawer).getByRole('radio', { name: /Yêu cầu bổ sung/ }),
    );
    await user.clear(comment);

    expect(submitButton).toBeDisabled();
    expect(
      within(drawer).getByText('Bắt buộc nhập ý kiến khi yêu cầu bổ sung.'),
    ).toBeInTheDocument();

    await user.type(comment, 'Đề nghị giải trình');

    expect(within(drawer).getByText('18/1000')).toBeInTheDocument();
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    await waitFor(() =>
      expect(submitReportReviewMock).toHaveBeenCalledWith({
        reportId: 148,
        version: 1,
        decision: 'rejected',
        comment: 'Đề nghị giải trình',
      }),
    );
    expect(toastMocks.success).toHaveBeenCalledWith(
      'Đã gửi yêu cầu bổ sung cho doanh nghiệp.',
    );
    expect(navigation.refresh).toHaveBeenCalledOnce();
    expect(screen.getByText('Báo cáo đã được thẩm định')).toBeInTheDocument();
    expect(screen.getAllByText('Yêu cầu bổ sung').length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('button', { name: 'Kết luận thẩm định' }),
    ).toBeNull();
  });

  it('submits an approval without a comment', async () => {
    const user = userEvent.setup();
    const reviewed: ReportReviewDetail = {
      ...createSampleReportReview(148),
      status: 'approved',
      statusLabel: 'Đã duyệt',
      version: 2,
      stepNotes: {},
      reviewComment: '',
    };
    submitReportReviewMock.mockResolvedValue(reviewed);

    renderShell({ stepNotes: {} });

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );

    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });

    await user.click(
      within(drawer).getByRole('radio', { name: /Đạt – Hoàn thành/ }),
    );
    await user.click(
      within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
    );

    await waitFor(() =>
      expect(submitReportReviewMock).toHaveBeenCalledWith({
        reportId: 148,
        version: 1,
        decision: 'approved',
        comment: '',
      }),
    );
    expect(toastMocks.success).toHaveBeenCalledWith('Đã phê duyệt báo cáo.');
    expect(navigation.refresh).toHaveBeenCalledOnce();
    expect(screen.getByText('Báo cáo đã được thẩm định')).toBeInTheDocument();
    expect(screen.getAllByText('Đã duyệt').length).toBeGreaterThan(0);
  });

  it('closes the drawer and refreshes when the report version conflicts', async () => {
    const user = userEvent.setup();
    submitReportReviewMock.mockRejectedValue(
      new ApiError({
        status: 412,
        code: 'REPORT_EDIT_CONFLICT',
        message: 'Báo cáo đã được thay đổi bởi người dùng khác.',
      }),
    );

    renderShell({ stepNotes: {} });

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });
    await user.click(
      within(drawer).getByRole('radio', { name: /Đạt – Hoàn thành/ }),
    );
    await user.click(
      within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
    );

    await waitFor(() => expect(navigation.refresh).toHaveBeenCalledOnce());
    expect(toastMocks.error).toHaveBeenCalledWith(
      'Báo cáo đã được thay đổi bởi người dùng khác. Đang tải lại dữ liệu mới nhất.',
    );
    expect(
      screen.queryByRole('dialog', { name: 'Kết luận thẩm định' }),
    ).toBeNull();
  });

  it('keeps the drawer open and shows an error toast on forbidden submission', async () => {
    const user = userEvent.setup();
    submitReportReviewMock.mockRejectedValue(
      new ApiError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Bạn không có quyền thực hiện thao tác này.',
      }),
    );

    renderShell({ stepNotes: {} });

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });
    await user.click(
      within(drawer).getByRole('radio', { name: /Đạt – Hoàn thành/ }),
    );
    await user.click(
      within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
    );

    await waitFor(() =>
      expect(toastMocks.error).toHaveBeenCalledWith(
        'Bạn không có quyền thực hiện thao tác này.',
      ),
    );
    expect(
      screen.getByRole('dialog', { name: 'Kết luận thẩm định' }),
    ).toBeInTheDocument();
    expect(navigation.refresh).not.toHaveBeenCalled();
  });

  it('maps server comment validation issues inline inside the drawer', async () => {
    const user = userEvent.setup();
    submitReportReviewMock.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu không hợp lệ.',
        details: {
          issues: [
            {
              path: 'comment',
              message: 'Vui lòng nhập ý kiến thẩm định khi yêu cầu bổ sung.',
            },
          ],
        },
      }),
    );

    renderShell({ stepNotes: {} });

    await user.click(
      screen.getByRole('button', { name: 'Kết luận thẩm định' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Kết luận thẩm định',
    });
    await user.click(
      within(drawer).getByRole('radio', { name: /Đạt – Hoàn thành/ }),
    );
    await user.click(
      within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
    );

    expect(await within(drawer).findByRole('alert')).toHaveTextContent(
      'Vui lòng nhập ý kiến thẩm định khi yêu cầu bổ sung.',
    );
    expect(toastMocks.error).not.toHaveBeenCalled();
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

    it('caps total comment length at 1000 characters and blocks submission when notes exceed it', async () => {
      const user = userEvent.setup();

      renderShell({
        stepNotes: {
          'general-production': [
            { id: '1', content: 'A'.repeat(480), createdAt: null },
            { id: '2', content: 'B'.repeat(480), createdAt: null },
            { id: '3', content: 'C'.repeat(100), createdAt: null },
          ],
        },
      });

      const comment = await openComment(user);
      const drawer = screen.getByRole('dialog', { name: 'Kết luận thẩm định' });

      expect(comment.maxLength).toBe(1000);
      expect(within(drawer).getByRole('alert')).toHaveTextContent(
        'Ý kiến thẩm định không được vượt quá 1000 ký tự.',
      );

      await user.click(
        within(drawer).getByRole('radio', { name: /Đạt – Hoàn thành/ }),
      );
      expect(
        within(drawer).getByRole('button', { name: /Gửi kết luận/ }),
      ).toBeDisabled();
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
