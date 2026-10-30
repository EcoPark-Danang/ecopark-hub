import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import { CreateUserDialog } from './CreateUserDialog';

describe('CreateUserDialog', () => {
  it('renders all fields and the expiry notice', () => {
    render(
      <CreateUserDialog
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
      />,
    );

    expect(screen.getByText('Mời cán bộ mới')).toBeInTheDocument();
    expect(screen.getByLabelText(/Họ và tên cán bộ/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Email nhận thư kích hoạt/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Số điện thoại/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Vai trò trong hệ thống/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        new RegExp(
          `Thời hạn hiệu lực của liên kết: ${INVITATION_EXPIRY_HOURS} giờ`,
          'i',
        ),
      ),
    ).toBeInTheDocument();
  });

  it('validates required fields before submitting', () => {
    const onSubmitAction = vi.fn();

    render(
      <CreateUserDialog
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={onSubmitAction}
      />,
    );

    const submitButton = screen.getByRole('button', {
      name: /Gửi lời mời kích hoạt/i,
    });
    fireEvent.click(submitButton);

    expect(onSubmitAction).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Họ tên phải có ít nhất 2 ký tự/i),
    ).toBeInTheDocument();
  });

  it('submits valid data when form is filled correctly', () => {
    const onSubmitAction = vi.fn();

    render(
      <CreateUserDialog
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={onSubmitAction}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Họ và tên cán bộ/i), {
      target: { value: 'Nguyễn Văn An' },
    });
    fireEvent.change(screen.getByLabelText(/Email nhận thư kích hoạt/i), {
      target: { value: 'an.nguyen@ecopark.local' },
    });
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), {
      target: { value: '0901234567' },
    });
    fireEvent.change(screen.getByLabelText(/Vai trò trong hệ thống/i), {
      target: { value: 'officer' },
    });

    const submitButton = screen.getByRole('button', {
      name: /Gửi lời mời kích hoạt/i,
    });
    fireEvent.click(submitButton);

    expect(onSubmitAction).toHaveBeenCalledWith({
      fullName: 'Nguyễn Văn An',
      email: 'an.nguyen@ecopark.local',
      phone: '0901234567',
      role: 'officer',
    });
  });

  it('disables actions when isPending is true', () => {
    render(
      <CreateUserDialog
        open={true}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
        isPending={true}
      />,
    );

    const submitButton = screen.getByRole('button', {
      name: /Đang phát hành thư/i,
    });
    expect(submitButton).toBeDisabled();
  });
});
