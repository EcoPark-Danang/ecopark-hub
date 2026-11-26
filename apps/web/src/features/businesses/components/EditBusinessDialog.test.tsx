import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import type { Business } from '../types';
import { EditBusinessDialog } from './EditBusinessDialog';

const business: Business = {
  id: 7,
  name: 'Công ty cũ',
  taxCode: '0401234567',
  email: 'old@example.com',
  phone: '0900000000',
  address: 'Đà Nẵng',
  zoneId: 1,
  zoneName: 'KCN Hòa Khánh',
  operatingStatus: 'active',
  isFdi: false,
  invitationStatus: 'uninvited',
  createdAt: '2026-11-09T00:00:00.000Z',
};

describe('EditBusinessDialog', () => {
  it('initializes the form when a selected business arrives after mount', () => {
    const view = render(
      <EditBusinessDialog
        business={null}
        open={false}
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
      />,
    );

    view.rerender(
      <EditBusinessDialog
        key={business?.id ?? 'edit-business-dialog'}
        business={business}
        open
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Tên doanh nghiệp')).toHaveValue('Công ty cũ');
  });

  it('keeps tax code and industrial zone read-only and submits editable fields', () => {
    const onSubmitAction = vi.fn();
    render(
      <EditBusinessDialog
        business={business}
        open
        onOpenChangeAction={vi.fn()}
        onSubmitAction={onSubmitAction}
      />,
    );

    expect(screen.getByLabelText('Mã số thuế')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Khu công nghiệp')).toHaveAttribute(
      'readonly',
    );

    fireEvent.change(screen.getByLabelText('Tên doanh nghiệp'), {
      target: { value: 'Công ty mới' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    expect(onSubmitAction).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Công ty mới' }),
    );
    const submitted = onSubmitAction.mock.calls[0]?.[0];
    expect(submitted).toBeDefined();
    expect(submitted).not.toHaveProperty('taxCode');
    expect(submitted).not.toHaveProperty('zoneId');
  });

  it('disables the cycle select and explains the lock when the cycle is locked', () => {
    const onSubmitAction = vi.fn();
    render(
      <EditBusinessDialog
        business={{
          ...business,
          reportCycleTypeId: 2,
          reportCycleLockedYear: 2026,
        }}
        open
        onOpenChangeAction={vi.fn()}
        onSubmitAction={onSubmitAction}
      />,
    );

    expect(screen.getByLabelText('Chu kỳ báo cáo')).toBeDisabled();
    expect(
      screen.getByText(
        'Chu kỳ báo cáo năm 2026 đã cố định, có thể đổi từ 01/01/2027',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(onSubmitAction.mock.calls[0]?.[0]).not.toHaveProperty(
      'reportCycleTypeId',
    );
  });

  it('keeps the cycle select enabled when no cycle is locked', () => {
    render(
      <EditBusinessDialog
        business={{ ...business, reportCycleLockedYear: null }}
        open
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Chu kỳ báo cáo')).toBeEnabled();
    expect(screen.queryByText(/đã cố định/)).not.toBeInTheDocument();
  });

  it('shows the lock message from a CYCLE_LOCKED_FOR_YEAR error by code', () => {
    render(
      <EditBusinessDialog
        business={business}
        open
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
        submitError={
          new ApiError({
            status: 409,
            code: 'CYCLE_LOCKED_FOR_YEAR',
            message: 'anything',
            details: { year: 2026, changeAllowedFrom: '2027-01-01' },
          })
        }
      />,
    );

    expect(
      screen.getByText(
        'Chu kỳ báo cáo năm 2026 đã cố định, có thể đổi từ 01/01/2027',
      ),
    ).toBeInTheDocument();
  });

  it('never offers the supplementary cycle', async () => {
    render(
      <EditBusinessDialog
        business={business}
        open
        onOpenChangeAction={vi.fn()}
        onSubmitAction={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByLabelText('Chu kỳ báo cáo'));
    expect(await screen.findAllByRole('option')).not.toHaveLength(0);
    expect(screen.queryByRole('option', { name: /Bổ sung/ })).toBeNull();
  });
});
