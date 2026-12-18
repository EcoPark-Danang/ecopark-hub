import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';
import { ApiError } from '@/lib/api/errors';

import type { Business } from '../types';
import { SendInvitationDialog } from './SendInvitationDialog';

const mockBusiness: Business = {
  id: 2,
  name: 'Công ty Cổ phần Nhựa Tân Á',
  taxCode: '0401892341',
  email: 'info@tanapackaging.com',
  phone: '0236.3771.222',
  address: 'Đường số 5, KCN Hòa Khánh',
  zoneId: 1,
  zoneName: 'Khu công nghiệp Hòa Khánh',
  operatingStatus: 'active',
  isFdi: false,
  invitationStatus: 'uninvited',
  createdAt: '2026-10-26T10:00:00.000Z',
};

describe('SendInvitationDialog', () => {
  it('renders business information and the expiry note', () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <SendInvitationDialog
        business={mockBusiness}
        open={true}
        onOpenChangeAction={onOpenChange}
        onConfirmAction={onConfirm}
      />,
    );

    expect(screen.getByText('Công ty Cổ phần Nhựa Tân Á')).toBeInTheDocument();
    expect(screen.getByText('0401892341')).toBeInTheDocument();
    expect(screen.getByText('info@tanapackaging.com')).toBeInTheDocument();
    expect(screen.getByText('Khu công nghiệp Hòa Khánh')).toBeInTheDocument();
    expect(
      screen.getByText(
        new RegExp(
          `Thời hạn hiệu lực của liên kết: ${INVITATION_EXPIRY_HOURS} giờ`,
          'i',
        ),
      ),
    ).toBeInTheDocument();
  });

  it('triggers onConfirm when clicking confirm button', () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <SendInvitationDialog
        business={mockBusiness}
        open={true}
        onOpenChangeAction={onOpenChange}
        onConfirmAction={onConfirm}
      />,
    );

    const confirmButton = screen.getByRole('button', {
      name: /Xác nhận gửi email/i,
    });
    fireEvent.click(confirmButton);

    expect(onConfirm).toHaveBeenCalledWith(mockBusiness);
  });

  it('shows an email field when the business has no email', () => {
    const onConfirm = vi.fn();
    const business: Business = { ...mockBusiness, email: null };

    render(
      <SendInvitationDialog
        business={business}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirm}
      />,
    );

    const confirmButton = screen.getByRole('button', {
      name: /Xác nhận gửi email/i,
    });
    expect(confirmButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Email nhận thư kích hoạt'), {
      target: { value: ' Info@X.vn ' },
    });
    expect(confirmButton).toBeEnabled();
    fireEvent.click(confirmButton);

    expect(onConfirm).toHaveBeenCalledWith(business, 'info@x.vn');
  });

  it('keeps the send button disabled for an invalid email', () => {
    render(
      <SendInvitationDialog
        business={{ ...mockBusiness, email: null }}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Email nhận thư kích hoạt'), {
      target: { value: 'nope' },
    });

    expect(
      screen.getByRole('button', { name: /Xác nhận gửi email/i }),
    ).toBeDisabled();
    expect(screen.getByText('Email không đúng định dạng.')).toBeInTheDocument();
  });

  it('prefills the email on resend and sends a changed email', () => {
    const onConfirm = vi.fn();
    const business: Business = { ...mockBusiness, invitationStatus: 'invited' };

    render(
      <SendInvitationDialog
        business={business}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirm}
      />,
    );

    const input = screen.getByLabelText('Email nhận thư kích hoạt');
    expect(input).toHaveValue('info@tanapackaging.com');
    fireEvent.change(input, { target: { value: 'moi@tanapackaging.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gửi lại/i }));

    expect(onConfirm).toHaveBeenCalledWith(business, 'moi@tanapackaging.com');
  });

  it('does not pass the email when it is unchanged', () => {
    const onConfirm = vi.fn();
    const business: Business = { ...mockBusiness, invitationStatus: 'invited' };

    render(
      <SendInvitationDialog
        business={business}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirm}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận gửi lại/i }));

    expect(onConfirm).toHaveBeenCalledWith(business);
  });

  it('does not show an email field for an uninvited business with email', () => {
    render(
      <SendInvitationDialog
        business={mockBusiness}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('Email nhận thư kích hoạt')).toBeNull();
  });

  it('shows a server issue on the email field', () => {
    render(
      <SendInvitationDialog
        business={{ ...mockBusiness, email: null }}
        open={true}
        onOpenChangeAction={vi.fn()}
        onConfirmAction={vi.fn()}
        submitError={
          new ApiError({
            status: 400,
            code: 'VALIDATION_ERROR',
            message: 'invalid',
            details: {
              issues: [{ path: 'email', message: 'Email bị từ chối.' }],
            },
          })
        }
      />,
    );

    expect(screen.getByText('Email bị từ chối.')).toBeInTheDocument();
  });
});
