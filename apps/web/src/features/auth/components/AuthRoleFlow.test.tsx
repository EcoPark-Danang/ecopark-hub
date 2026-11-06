import { useState } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AuthRoleProvider } from './AuthRoleProvider';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm } from './LoginForm';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('next/link', () => ({ default: 'a' }));

function AuthRoleFlowHarness() {
  const [screen, setScreen] = useState<'login' | 'forgot'>('login');

  return (
    <>
      <button onClick={() => setScreen('forgot')} type="button">
        Mở quên mật khẩu
      </button>
      {screen === 'login' ? <LoginForm /> : <ForgotPasswordForm />}
    </>
  );
}

describe('auth role flow', () => {
  it('keeps the selected staff tab when moving from login to password recovery', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AuthRoleProvider>
          <AuthRoleFlowHarness />
        </AuthRoleProvider>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));
    await user.click(screen.getByRole('button', { name: 'Mở quên mật khẩu' }));

    expect(screen.getByRole('tab', { name: 'Cán bộ quản lý' })).toHaveAttribute(
      'data-state',
      'active',
    );
    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
  });
});
