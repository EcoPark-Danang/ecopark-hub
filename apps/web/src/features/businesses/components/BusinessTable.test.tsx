import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Business } from '../types';
import { BusinessTable } from './BusinessTable';

const mockBusinesses: Business[] = [
  {
    id: 1,
    name: 'Công ty Cơ khí Minh Phát',
    taxCode: '0401234567',
    email: 'contact@minhphat.vn',
    phone: '0236.3842.111',
    address: 'Đường số 3, KCN Hòa Khánh',
    zoneId: 1,
    zoneName: 'Khu công nghiệp Hòa Khánh',
    operatingStatus: 'active',
    isFdi: false,
    invitationStatus: 'active',
    createdAt: '2026-10-15T03:00:00.000Z',
  },
  {
    id: 2,
    name: 'Công ty Bao bì Tân Á',
    taxCode: '0401892341',
    email: 'info@tana.vn',
    phone: '0236.3771.222',
    address: 'Đường số 5, KCN Hòa Khánh',
    zoneId: 1,
    zoneName: 'Khu công nghiệp Hòa Khánh',
    operatingStatus: 'active',
    isFdi: true,
    invitationStatus: 'uninvited',
    createdAt: '2026-10-26T10:00:00.000Z',
  },
];

describe('BusinessTable', () => {
  it('renders businesses rows with correct data and badges', () => {
    const onToggleSelectAll = vi.fn();
    const onToggleSelectRow = vi.fn();
    const onRowClick = vi.fn();
    const onSendInvitationClick = vi.fn();

    render(
      <BusinessTable
        businesses={mockBusinesses}
        selectedIds={[]}
        onToggleSelectAllAction={onToggleSelectAll}
        onToggleSelectRowAction={onToggleSelectRow}
        onRowClickAction={onRowClick}
        onSendInvitationClickAction={onSendInvitationClick}
      />,
    );

    expect(screen.getByText('Công ty Cơ khí Minh Phát')).toBeInTheDocument();
    expect(screen.getByText('Công ty Bao bì Tân Á')).toBeInTheDocument();
    expect(screen.getByText('FDI')).toBeInTheDocument();
    expect(screen.getByText('Chưa kích hoạt')).toBeInTheDocument();
    expect(screen.getByText('Đã kích hoạt')).toBeInTheDocument();
  });

  it('triggers onSendInvitationClick when clicking invite button', () => {
    const onToggleSelectAll = vi.fn();
    const onToggleSelectRow = vi.fn();
    const onRowClick = vi.fn();
    const onSendInvitationClick = vi.fn();

    render(
      <BusinessTable
        businesses={mockBusinesses}
        selectedIds={[]}
        onToggleSelectAllAction={onToggleSelectAll}
        onToggleSelectRowAction={onToggleSelectRow}
        onRowClickAction={onRowClick}
        onSendInvitationClickAction={onSendInvitationClick}
      />,
    );

    const inviteBtn = screen.getByRole('button', { name: /Gửi thư mời/i });
    fireEvent.click(inviteBtn);

    expect(onSendInvitationClick).toHaveBeenCalledWith(mockBusinesses[1]);
  });
});
