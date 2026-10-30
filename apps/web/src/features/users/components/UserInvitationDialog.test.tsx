import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import type { ManagedUser } from '../types';
import { UserInvitationDialog } from './UserInvitationDialog';

const mockUser: ManagedUser = {
  id: 2,
  email: 'officer@ecopark.local',
  fullName: 'Nguyễn Văn Kiểm',
  role: 'officer',
  status: 'invited',
  phone: '0902345678',
  zoneIds: [1],
  invitedAt: '2026-10-29T10:00:00.000Z',
  onboardedAt: null,
  lastLoginAt: null,
  invitationExpired: true,
  createdAt: '2026-10-29T10:00:00.000Z',
};

describe('UserInvitationDialog', () => {
  it('shows recipient and explains the old link is revoked', () => {
    render(
      <UserInvitationDialog
        user={mockUser}
        open
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
      />,
    );

    expect(screen.getByText(mockUser.fullName)).toBeInTheDocument();
    expect(screen.getAllByText(mockUser.email).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        new RegExp(`hiệu lực trong ${INVITATION_EXPIRY_HOURS} giờ`, 'i'),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/liên kết kích hoạt cũ/i)).toBeInTheDocument();
  });

  it('confirms resend with the selected user', () => {
    const onConfirm = vi.fn();

    render(
      <UserInvitationDialog
        user={mockUser}
        open
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gửi lại/i }));

    expect(onConfirm).toHaveBeenCalledWith(mockUser);
  });

  it('disables controls while the invitation is pending', () => {
    render(
      <UserInvitationDialog
        user={mockUser}
        open
        isPending
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: /Đang gửi email/i }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: /Hủy bỏ/i })).toBeDisabled();
  });
});
