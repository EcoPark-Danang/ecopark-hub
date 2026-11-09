import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Business } from '../types';
import { DeleteBusinessDialog } from './DeleteBusinessDialog';

const business: Business = {
  id: 7,
  name: 'Công ty cần xóa',
  taxCode: '0401234567',
  email: null,
  phone: null,
  address: null,
  zoneId: 1,
  zoneName: 'KCN Hòa Khánh',
  operatingStatus: 'active',
  isFdi: false,
  invitationStatus: 'uninvited',
  createdAt: '2026-11-09T00:00:00.000Z',
};

describe('DeleteBusinessDialog', () => {
  it('requires explicit confirmation before deleting', () => {
    const onConfirmAction = vi.fn();
    render(
      <DeleteBusinessDialog
        business={business}
        open
        onOpenChangeAction={vi.fn()}
        onConfirmAction={onConfirmAction}
      />,
    );

    expect(onConfirmAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Xóa doanh nghiệp' }));
    expect(onConfirmAction).toHaveBeenCalledWith(business);
  });
});
