import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
  register: vi.fn(),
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

    expect(await screen.findByText('Email không hợp lệ.')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('navigates to the role home after a successful login', async () => {
    loginMock.mockResolvedValue({
      user: {
        id: 1,
        email: 'admin@ecopark.local',
        fullName: 'Quản trị viên',
        role: 'admin',
        businessId: null,
        zoneIds: [],
        isActive: true,
      },
    });
    renderForm();

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'admin@ecopark.local' },
    });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), {
      target: { value: 'Admin@12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'admin@ecopark.local',
        password: 'Admin@12345',
      });
    });
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/tong-quan');
    });
  });
});
