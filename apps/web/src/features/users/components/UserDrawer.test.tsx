import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ManagedUser } from '../types';
import { UserDrawer } from './UserDrawer';

const user: ManagedUser = {
  id: 7,
  email: 'officer@example.com',
  fullName: 'Nguyễn Văn An',
  role: 'officer',
  status: 'active',
  phone: '0900000000',
  zoneIds: [2, 3],
  invitedAt: null,
  onboardedAt: null,
  lastLoginAt: '2026-11-01T08:00:00.000Z',
  invitationExpired: false,
  createdAt: '2026-10-01T08:00:00.000Z',
};

describe('UserDrawer', () => {
  it('renders user details and invokes edit/disable actions', () => {
    const onEdit = vi.fn();
    const onDisable = vi.fn();

    render(
      <UserDrawer
        user={user}
        open={true}
        onOpenChangeAction={vi.fn()}
        onEditClickAction={onEdit}
        onResendInvitationClickAction={vi.fn()}
        onDisableClickAction={onDisable}
        onEnableClickAction={vi.fn()}
      />,
    );

    expect(screen.getAllByText('Nguyễn Văn An')).not.toHaveLength(0);
    expect(screen.getAllByText('officer@example.com')).not.toHaveLength(0);
    expect(screen.getByText('0900000000')).toBeInTheDocument();
    expect(screen.getByText('Thông tin tài khoản')).toBeInTheDocument();

    const editButton = screen.getByRole('button', { name: 'Chỉnh sửa' });
    const disableButton = screen.getByRole('button', {
      name: /Vô hiệu hóa/i,
    });

    expect(editButton).toHaveClass('shadow-sm');
    expect(disableButton).toHaveClass('border-red-200', 'bg-red-50');

    fireEvent.click(editButton);
    fireEvent.click(disableButton);

    expect(onEdit).toHaveBeenCalledWith(user);
    expect(onDisable).toHaveBeenCalledWith(user);
  });

  it('does not show disable for an admin', () => {
    render(
      <UserDrawer
        user={{ ...user, role: 'admin' }}
        open={true}
        onOpenChangeAction={vi.fn()}
        onEditClickAction={vi.fn()}
        onResendInvitationClickAction={vi.fn()}
        onDisableClickAction={vi.fn()}
        onEnableClickAction={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', { name: /Vô hiệu hóa/i }),
    ).not.toBeInTheDocument();
  });

  it('uses semantic colors for invitation and restore actions', () => {
    const onResend = vi.fn();
    const onEnable = vi.fn();

    const { rerender } = render(
      <UserDrawer
        user={{ ...user, status: 'invited' }}
        open={true}
        onOpenChangeAction={vi.fn()}
        onEditClickAction={vi.fn()}
        onResendInvitationClickAction={onResend}
        onDisableClickAction={vi.fn()}
        onEnableClickAction={onEnable}
      />,
    );

    const resendButton = screen.getByRole('button', {
      name: 'Gửi lại lời mời',
    });
    expect(resendButton).toHaveClass('border-amber-300', 'bg-amber-50');
    fireEvent.click(resendButton);
    expect(onResend).toHaveBeenCalledWith({ ...user, status: 'invited' });

    rerender(
      <UserDrawer
        user={{ ...user, status: 'disabled' }}
        open={true}
        onOpenChangeAction={vi.fn()}
        onEditClickAction={vi.fn()}
        onResendInvitationClickAction={vi.fn()}
        onDisableClickAction={vi.fn()}
        onEnableClickAction={onEnable}
      />,
    );

    const enableButton = screen.getByRole('button', { name: 'Kích hoạt lại' });
    expect(enableButton).toHaveClass('border-emerald-200', 'bg-emerald-50');
    fireEvent.click(enableButton);
    expect(onEnable).toHaveBeenCalledWith({ ...user, status: 'disabled' });
  });
});
