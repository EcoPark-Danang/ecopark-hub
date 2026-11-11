import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportGeneralStep } from './ReportGeneralStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportGeneralStep', () => {
  beforeEach(() => {
    push.mockReset();
  });

  it('renders the supplied identity and contact fields', () => {
    render(<ReportGeneralStep />);

    expect(
      screen.getByLabelText('Tên Đơn vị / Doanh nghiệp (DN)'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Mã số thuế / Mã số doanh nghiệp'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Khu công nghiệp trực thuộc'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Địa chỉ trụ sở / nhà xưởng trong KCN'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Họ và tên người cung cấp thông tin'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Chức danh / Phòng ban')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Số điện thoại liên hệ / Hotline'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email công vụ')).toBeInTheDocument();
  });

  it('shows required validation and does not navigate for an empty form', async () => {
    const user = userEvent.setup();
    render(<ReportGeneralStep />);

    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));

    expect(
      await screen.findByText('Vui lòng nhập tên doanh nghiệp'),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('saves valid local input and navigates to step two', async () => {
    const user = userEvent.setup();
    render(<ReportGeneralStep />);

    await user.type(
      screen.getByLabelText('Tên Đơn vị / Doanh nghiệp (DN)'),
      'Công ty X',
    );
    await user.type(
      screen.getByLabelText('Mã số thuế / Mã số doanh nghiệp'),
      '0400123456',
    );
    await user.selectOptions(
      screen.getByLabelText('Khu công nghiệp trực thuộc'),
      'hoa-khanh',
    );
    await user.type(
      screen.getByLabelText('Địa chỉ trụ sở / nhà xưởng trong KCN'),
      'Đường số 1',
    );
    await user.type(
      screen.getByLabelText('Họ và tên người cung cấp thông tin'),
      'Nguyễn Văn An',
    );
    await user.type(
      screen.getByLabelText('Số điện thoại liên hệ / Hotline'),
      '0905123456',
    );
    await user.type(screen.getByLabelText('Email công vụ'), 'an@example.com');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    expect(
      await screen.findByText('Đã lưu bản nháp trên giao diện'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/doanh-nghiep/bao-cao/nop-bao-cao/2');
    });
  });
});
