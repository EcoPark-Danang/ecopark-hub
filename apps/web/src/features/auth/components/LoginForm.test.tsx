import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { login } from '../api/auth.api';
import { LoginForm } from './LoginForm';

const replace = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
}));

vi.mock('next/link', () => ({ default: 'a' }));

vi.mock('../api/auth.api', () => ({
  login: vi.fn(),
  logout: vi.fn(),
}));

const loginMock = vi.mocked(login);

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LoginForm />
    </QueryClientProvider>,
  );
}

describe('LoginForm', () => {
  beforeEach(() => {
    loginMock.mockReset();
    replace.mockReset();
    refresh.mockReset();
  });

  it('shows validation messages without calling the API', async () => {
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(
      await screen.findByText('Mã số thuế không hợp lệ.'),
    ).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('switches to the staff email form when the staff tab is selected', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(await screen.findByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Mã số thuế/)).not.toBeInTheDocument();
  });

  it('links to password recovery', () => {
    renderForm();

    expect(screen.getByRole('link', { name: 'Quên mật khẩu' })).toHaveAttribute(
      'href',
      '/quen-mat-khau',
    );
  });

  it('navigates to the role home after a successful login', async () => {
    loginMock.mockResolvedValue({
      user: {
        id: 1,
        email: 'admin@ecopark.local',
        fullName: 'Quản trị viên',
        role: 'admin',
        status: 'active',
        businessId: null,
        zoneIds: [],
        onboardingRequired: false,
      },
    });
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu truy cập/), {
      target: { value: 'Admin@12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        type: 'business',
        taxCode: '0401234567',
        password: 'Admin@12345',
      });
    });
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/quan-tri');
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('sends an activated business to onboarding before the portal', async () => {
    loginMock.mockResolvedValue({
      user: {
        id: 8,
        email: 'business@ecopark.local',
        fullName: 'Công ty Example',
        role: 'business',
        status: 'active',
        businessId: 21,
        zoneIds: [1],
        onboardingRequired: true,
      },
    });
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu truy cập/), {
      target: { value: 'Business@12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/doanh-nghiep/xac-nhan-thong-tin'),
    );
  });

  it('shows the canonical credential message for a failed login', async () => {
    loginMock.mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'upstream message',
      }),
    );
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu truy cập/), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(
      await screen.findByText('Email hoặc mật khẩu không đúng.'),
    ).toBeInTheDocument();
  });

  it('shows the network message when login cannot reach the server', async () => {
    loginMock.mockRejectedValue(
      new ApiError({
        status: 503,
        code: 'NETWORK_ERROR',
        message: 'upstream message',
      }),
    );
    renderForm();

    fireEvent.change(screen.getByLabelText(/^Mã số thuế/), {
      target: { value: '0401234567' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu truy cập/), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(
      await screen.findByText(
        'Không thể kết nối tới máy chủ. Kiểm tra mạng và thử lại.',
      ),
    ).toBeInTheDocument();
  });
});
