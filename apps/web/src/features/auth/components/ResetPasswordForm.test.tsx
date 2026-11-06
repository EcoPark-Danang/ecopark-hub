import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { confirmPasswordReset } from '../api/auth.api';
import { ResetPasswordForm } from './ResetPasswordForm';

vi.mock('../api/auth.api', () => ({
  confirmPasswordReset: vi.fn(),
}));

const confirmResetMock = vi.mocked(confirmPasswordReset);

function renderForm(
  props: Parameters<typeof ResetPasswordForm>[0] = {
    token: 'reset-token-sample',
    isValid: true,
  },
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ResetPasswordForm {...props} />
    </QueryClientProvider>,
  );
}

describe('ResetPasswordForm', () => {
  afterEach(() => {
    confirmResetMock.mockReset();
  });

  it('renders invalid link card when isValid is false', () => {
    renderForm({ token: 'invalid-token', isValid: false });

    expect(
      screen.getByRole('heading', { name: 'Liên kết không hợp lệ' }),
    ).toBeInTheDocument();
  });

  it('uses the shared back-to-login link treatment', () => {
    renderForm();

    expect(
      screen.getByRole('link', { name: 'Quay lại Đăng nhập' }),
    ).toHaveAttribute('href', '/dang-nhap');
    expect(screen.queryByText('Nhớ mật khẩu rồi?')).not.toBeInTheDocument();
  });

  it('submits form and displays success screen on completion', async () => {
    confirmResetMock.mockResolvedValueOnce(undefined);

    renderForm();

    expect(
      screen.getByRole('heading', { name: 'Đặt lại mật khẩu' }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Mật khẩu mới/), {
      target: { value: 'NewPassword-2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu mới/), {
      target: { value: 'NewPassword-2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đặt lại mật khẩu' }));

    await waitFor(() => {
      expect(confirmResetMock).toHaveBeenCalledWith(
        'reset-token-sample',
        'NewPassword-2026!',
      );
    });

    expect(
      await screen.findByRole('heading', { name: 'Mật khẩu đã được cập nhật' }),
    ).toBeInTheDocument();
  });
});
