import { render, screen } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';

import { ReportNumberField } from './ReportNumberField';

function Harness({ step }: { step?: string }) {
  const form = useForm<{ cost?: number }>();
  return (
    <FormProvider {...form}>
      <ReportNumberField<{ cost?: number }>
        label="Chi phí vận hành"
        name="cost"
        step={step}
        unit="tr.đ/tháng"
      />
    </FormProvider>
  );
}

describe('ReportNumberField', () => {
  it('allows decimal input when a decimal step is given', () => {
    render(<Harness step="0.01" />);

    expect(screen.getByLabelText('Chi phí vận hành')).toHaveAttribute(
      'step',
      '0.01',
    );
  });

  it('keeps the browser whole-number default without a step', () => {
    render(<Harness />);

    expect(screen.getByLabelText('Chi phí vận hành')).not.toHaveAttribute(
      'step',
    );
  });
});
