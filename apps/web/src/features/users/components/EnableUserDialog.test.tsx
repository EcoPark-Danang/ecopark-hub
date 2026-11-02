import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ManagedUser } from '../types';
import { EnableUserDialog } from './EnableUserDialog';

const user: ManagedUser = {
  id: 8,
  email: 'disabled@example.com',
  fullName: 'Tài khoản cũ',
  role: 'viewer',
  status: 'disabled',
  phone: null,
  zoneIds: [],
  invitedAt: null,
  onboardedAt: null,
  lastLoginAt: null,
  invitationExpired: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('EnableUserDialog', () => {
  it('confirms enabling a disabled user', () => {
    const onConfirm = vi.fn();
    render(
      <EnableUserDialog
        user={user}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirm}
      />,
    );

    expect(screen.getByText('Kích hoạt lại tài khoản')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Xác nhận kích hoạt lại' }),
    );
    expect(onConfirm).toHaveBeenCalledWith(user);
  });
});
