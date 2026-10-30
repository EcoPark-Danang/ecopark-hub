import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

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

  it('disables send button if business has no email', () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    const noEmailBusiness: Business = {
      ...mockBusiness,
      email: null,
    };

    render(
      <SendInvitationDialog
        business={noEmailBusiness}
        open={true}
        onOpenChangeAction={onOpenChange}
        onConfirmAction={onConfirm}
      />,
    );

    const confirmButton = screen.getByRole('button', {
      name: /Xác nhận gửi email/i,
    });
    expect(confirmButton).toBeDisabled();
    expect(
      screen.getByText(/Doanh nghiệp này chưa có email/i),
    ).toBeInTheDocument();
  });
});
