import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ManagedUser } from '../types';
import { DisableUserDialog } from './DisableUserDialog';

const mockUser: ManagedUser = {
  id: 3,
  email: 'quang.officer@ecopark.local',
  fullName: 'Quang Officer',
  role: 'officer',
  status: 'active',
  phone: '0961140579',
  zoneIds: [1],
  invitedAt: '2026-10-29T10:00:00.000Z',
  onboardedAt: '2026-10-29T10:05:00.000Z',
  lastLoginAt: '2026-10-29T10:10:00.000Z',
  invitationExpired: false,
  createdAt: '2026-10-29T10:00:00.000Z',
};

describe('DisableUserDialog', () => {
  it('renders target user info and warning callout', () => {
    render(
      <DisableUserDialog
        user={mockUser}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
      />,
    );

    expect(screen.getByText('Vô hiệu hóa tài khoản')).toBeInTheDocument();
    expect(screen.getByText(mockUser.fullName)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(mockUser.email))).toBeInTheDocument();
    expect(screen.getByText('Cán bộ quản lý')).toBeInTheDocument();
    expect(
      screen.getByText(/Tài khoản sẽ bị vô hiệu hóa ngay lập tức/i),
    ).toBeInTheDocument();
  });

  it('triggers onConfirmAction when clicking confirm button', () => {
    const onConfirmAction = vi.fn();

    render(
      <DisableUserDialog
        user={mockUser}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirmAction}
      />,
    );

    const confirmButton = screen.getByRole('button', {
      name: /Xác nhận vô hiệu hóa/i,
    });
    fireEvent.click(confirmButton);

    expect(onConfirmAction).toHaveBeenCalledWith(mockUser);
  });

  it('disables buttons when isPending is true', () => {
    render(
      <DisableUserDialog
        user={mockUser}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
        isPending={true}
      />,
    );

    const confirmButton = screen.getByRole('button', {
      name: /Đang xử lý/i,
    });
    expect(confirmButton).toBeDisabled();
  });
});
