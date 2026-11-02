import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ManagedUser } from '../types';
import { UserManagement } from './UserManagement';

const user: ManagedUser = {
  id: 7,
  email: 'officer@example.com',
  fullName: 'Nguyễn Văn An',
  role: 'officer',
  status: 'active',
  phone: '0900000000',
  zoneIds: [],
  invitedAt: null,
  onboardedAt: null,
  lastLoginAt: null,
  invitationExpired: false,
  createdAt: '2026-10-01T08:00:00.000Z',
};

const mutate = vi.fn();
vi.mock('../hooks/useUsers', () => ({
  useUsers: () => ({
    data: {
      items: [user],
      total: 1,
      stats: { total: 1, invited: 0, active: 1, disabled: 0 },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      },
    },
    isLoading: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateUser: () => ({ mutate, isPending: false }),
  useUpdateUser: () => ({ mutate, isPending: false }),
  useResendUserInvitation: () => ({ mutate, isPending: false }),
  useDisableUser: () => ({ mutate, isPending: false }),
  useEnableUser: () => ({ mutate, isPending: false }),
}));

describe('UserManagement row interactions', () => {
  it('opens detail on row click and keeps row actions from opening it', () => {
    render(<UserManagement />);

    fireEvent.click(screen.getByText('Nguyễn Văn An'));
    expect(screen.getByRole('dialog')).toHaveTextContent('Thông tin tài khoản');

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Vô hiệu hóa Nguyễn Văn An' }),
    );

    expect(screen.queryByText('Thông tin tài khoản')).not.toBeInTheDocument();
    expect(screen.getByText('Vô hiệu hóa tài khoản')).toBeInTheDocument();
  });
});
