import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestPasswordReset } from '../api/auth.api';
import { ForgotPasswordForm } from './ForgotPasswordForm';

vi.mock('../api/auth.api', () => ({
  requestPasswordReset: vi.fn(),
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
  });

  it('switches to the staff email form', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Mã số thuế/)).not.toBeInTheDocument();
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
    fireEvent.click(screen.getByRole('link', { name: 'Đăng nhập ngay' }));

    expect(screen.getByLabelText(/^Mã số thuế/)).toHaveValue('');
    expect(screen.getByRole('tab', { name: 'Doanh nghiệp' })).toHaveAttribute(
      'data-state',
      'active',
    );
  });
});
