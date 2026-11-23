import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useFieldArray, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { type ByproductExchangeReportValues } from '../schemas/report-step-byproduct-exchange';
import { ReportExchangePartnersTable } from './ReportExchangeTables';

function TestForm({ onSubmit }: { onSubmit: (value: unknown) => void }) {
  const form = useForm<ByproductExchangeReportValues>({
    defaultValues: {
      hasExchanged: 'yes',
      exchangePartners: [
        {
          name: 'Đối tác A',
          industry: 'Cơ khí',
          volume: '10',
          frequency: 'weekly',
          exchangeType: 'commercial',
        },
      ],
      demandRows: [{ material: 'Kim loại', purpose: '' }],
      barriers: [],
      barrierNotes: '',
      sharePublic: false,
      platformFeatures: [],
    },
  });
  const partners = useFieldArray({
    control: form.control,
    name: 'exchangePartners',
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <ReportExchangePartnersTable
          appendPartner={partners.append}
          control={form.control}
          partnerFields={partners.fields}
          register={form.register}
          removePartner={partners.remove}
        />
        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  );
}

describe('ReportExchangePartnersTable', () => {
  it('keeps Select values connected to the field array form state', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<TestForm onSubmit={onSubmit} />);

    await user.click(
      screen.getByRole('combobox', { name: 'Tần suất trao đổi đối tác 1' }),
    );
    await user.click(
      screen.getByRole('option', { name: 'Định kỳ hàng tháng' }),
    );
    await user.click(
      screen.getByRole('combobox', { name: 'Hình thức trao đổi đối tác 1' }),
    );
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['Mua bán', 'Miễn phí', 'Khác']);
    await user.click(screen.getByRole('option', { name: 'Khác' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        exchangePartners: [
          expect.objectContaining({
            exchangeType: 'other',
            frequency: 'monthly',
          }),
        ],
      }),
      expect.anything(),
    );
  });
});
