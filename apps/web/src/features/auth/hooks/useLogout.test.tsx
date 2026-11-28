import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { logout } from '../api/auth.api';
import { useLogout } from './useLogout';

const replace = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
}));

vi.mock('../api/auth.api', () => ({
  logout: vi.fn(),
}));

const logoutMock = vi.mocked(logout);

describe('useLogout', () => {
  it('refreshes the server component tree after logout', async () => {
    logoutMock.mockResolvedValue(undefined);
    replace.mockReset();
    refresh.mockReset();
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });

    const { result } = renderHook(() => useLogout(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    });

    act(() => {
      result.current.mutate();
    });

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dang-nhap'));
    expect(refresh).toHaveBeenCalledOnce();
  });
});
