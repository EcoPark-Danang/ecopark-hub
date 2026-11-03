import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { ManagedUser } from '../types';
import { EditUserDialog } from './EditUserDialog';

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

describe('EditUserDialog', () => {
  it('keeps email read-only and submits editable fields', async () => {
    const onSubmit = vi.fn();
    const userActions = userEvent.setup();
    render(
      <EditUserDialog
        user={user}
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={onSubmit}
      />,
    );

    const email = screen.getByLabelText(/Email đăng nhập/i);
    expect(email).toHaveAttribute('readonly');
    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: 'Tên đã sửa' },
    });
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), {
      target: { value: '' },
    });
    await userActions.click(screen.getByLabelText(/Vai trò/i));
    await userActions.click(screen.getByRole('option', { name: /Người xem/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    expect(onSubmit).toHaveBeenCalledWith({
      fullName: 'Tên đã sửa',
      phone: null,
      role: 'viewer',
    });
  });

  it('shows validation and does not submit an invalid name', () => {
    const onSubmit = vi.fn();
    render(
      <EditUserDialog
        user={user}
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={onSubmit}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: 'A' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/ít nhất 2 ký tự/i)).toBeInTheDocument();
  });

  it('renders admin role as read-only', () => {
    render(
      <EditUserDialog
        user={{ ...user, role: 'admin' }}
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/Vai trò/i)).toBeDisabled();
    expect(screen.getByRole('combobox')).toHaveTextContent('Quản trị viên');
  });
});
