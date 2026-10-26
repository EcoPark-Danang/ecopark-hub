import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PendingNotice } from './PendingNotice';
import { RegisterTypeTabs } from './RegisterTypeTabs';

vi.mock('next/link', () => ({ default: 'a' }));

function renderTabs() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <RegisterTypeTabs />
    </QueryClientProvider>,
  );
}

describe('RegisterTypeTabs', () => {
  it('shows business and staff registration forms', async () => {
    const user = userEvent.setup();
    renderTabs();

    expect(screen.getByLabelText('Tên doanh nghiệp')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Cán bộ quản lý' }));

    expect(await screen.findByLabelText('Họ và tên')).toBeInTheDocument();
  });

  it('shows the pending notice copy', () => {
    render(<PendingNotice email="contact@minhphat.vn" />);

    expect(
      screen.getByText(/đang chờ quản trị viên phê duyệt/i),
    ).toBeInTheDocument();
  });
});
