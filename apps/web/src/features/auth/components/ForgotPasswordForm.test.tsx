import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestPasswordReset } from '../api/auth.api';
import { ForgotPasswordForm } from './ForgotPasswordForm';

vi.mock('../api/auth.api', () => ({
  requestPasswordReset: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn() },
}));

const requestResetMock = vi.mocked(requestPasswordReset);

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ForgotPasswordForm />
    </QueryClientProvider>,
  );
}

describe('ForgotPasswordForm', () => {
  afterEach(() => {
    requestResetMock.mockReset();
    vi.mocked(toast.success).mockReset();
  });

  it('switches to the staff email form', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Mã số thuế/)).not.toBeInTheDocument();
  });

  it('shows the role toast when switching account type', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(toast.success).toHaveBeenCalledWith(
      'Đã chọn chế độ: Cán bộ điều tra / Tổ công tác liên ngành',
      expect.objectContaining({ id: 'login-role-selection' }),
    );
  });

  it('keeps the selected account type when returning to login', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(
      screen.getByRole('link', { name: 'Quay lại Đăng nhập' }),
    ).toHaveAttribute('href', '/dang-nhap');
  });

  it('shows role-specific guidance for business and staff accounts', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(
      screen.getByText(
        'Chọn đúng loại tài khoản và nhập thông tin đã đăng ký. Liên kết đặt lại mật khẩu sẽ được gửi qua email mà doanh nghiệp đã đăng ký trước đó.',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(
      screen.getByText(
        'Chọn đúng loại tài khoản và nhập thông tin đã đăng ký. Liên kết đặt lại mật khẩu sẽ được gửi qua email.',
      ),
    ).toBeInTheDocument();
  });

  it('submits a business reset request and shows the success state', async () => {
    requestResetMock.mockResolvedValueOnce(undefined);
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Gửi liên kết đặt lại/ }),
    );

    await waitFor(() => {
      expect(requestResetMock).toHaveBeenCalledWith({
        type: 'business',
        taxCode: '0401234567',
      });
    });
    expect(
      await screen.findByRole('heading', { name: 'Kiểm tra email của bạn' }),
    ).toBeInTheDocument();
  });

  it('resets the success state when returning to login', async () => {
    requestResetMock.mockResolvedValueOnce(undefined);
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Gửi liên kết đặt lại/ }),
    );
    await screen.findByRole('heading', { name: 'Kiểm tra email của bạn' });

    fireEvent.click(screen.getByRole('link', { name: /Quay lại đăng nhập/ }));

    expect(
      screen.getByRole('heading', { name: 'Quên mật khẩu?' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Mã số thuế/)).toHaveValue('');
    expect(screen.getByRole('tab', { name: 'Doanh nghiệp' })).toHaveAttribute(
      'data-state',
      'active',
    );
  });

  it('clears draft values when clicking the login link from the form', () => {
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.click(screen.getByRole('link', { name: 'Quay lại Đăng nhập' }));

    expect(screen.getByLabelText(/^Mã số thuế/)).toHaveValue('');
    expect(screen.getByRole('tab', { name: 'Doanh nghiệp' })).toHaveAttribute(
      'data-state',
      'active',
    );
  });
});
