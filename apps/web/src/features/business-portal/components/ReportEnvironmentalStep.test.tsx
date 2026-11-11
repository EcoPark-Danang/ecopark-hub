import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportEnvironmentalStep } from './ReportEnvironmentalStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportEnvironmentalStep', () => {
  beforeEach(() => {
    push.mockReset();
  });

  it('renders the environmental status controls and progress copy', () => {
    render(<ReportEnvironmentalStep />);

    expect(screen.getByText('Bước 3 / 9')).toBeInTheDocument();
    expect(screen.getByText('33%')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: /Hồ sơ môi trường đã phê duyệt/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Đã có' })).toBeChecked();
    expect(
      screen.getByPlaceholderText('Nhập số/mã giấy phép môi trường (nếu có)'),
    ).toBeInTheDocument();
    expect(screen.getByText(/PDF, DOC, DOCX, ZIP/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu & Tiếp tục' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/2',
    );
  });

  it('displays a valid file and rejects unsupported or oversized files locally', async () => {
    const user = userEvent.setup();
    const { container } = render(<ReportEnvironmentalStep />);
    const input = container.querySelector('input[type="file"]');

    expect(input).not.toBeNull();
    if (!(input instanceof HTMLInputElement))
      throw new Error('File input not found');
    await user.upload(
      input,
      new File(['pdf'], 'ho-so.pdf', { type: 'application/pdf' }),
    );
    expect(screen.getByText('ho-so.pdf')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xóa tệp ho-so.pdf' }));
    expect(screen.queryByText('ho-so.pdf')).not.toBeInTheDocument();

    fireEvent.change(input, {
      target: {
        files: [
          new File(['text'], 'ho-so.exe', { type: 'application/octet-stream' }),
        ],
      },
    });
    expect(
      screen.getByText('Định dạng tệp không được hỗ trợ hoặc vượt quá 25MB'),
    ).toBeInTheDocument();

    const oversized = new File(
      [new Uint8Array(25 * 1024 * 1024 + 1)],
      'large.pdf',
      { type: 'application/pdf' },
    );
    fireEvent.change(input, { target: { files: [oversized] } });
    expect(
      screen.getByText('Định dạng tệp không được hỗ trợ hoặc vượt quá 25MB'),
    ).toBeInTheDocument();
  });

  it('moves to step 4 after submitting valid step 3 data', async () => {
    const user = userEvent.setup();
    render(<ReportEnvironmentalStep />);

    await user.click(screen.getByRole('button', { name: 'Lưu & Tiếp tục' }));

    await vi.waitFor(() => {
      expect(push).toHaveBeenCalledWith('/doanh-nghiep/bao-cao/nop-bao-cao/4');
    });
  });
});
