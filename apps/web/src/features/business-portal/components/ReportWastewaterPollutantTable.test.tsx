import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useFieldArray, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import type { Step3WastewaterReuseValues } from '../schemas/step3-wastewater-reuse';
import { ReportWastewaterPollutantTable } from './ReportWastewaterPollutantTable';

function TestForm({ onSubmit }: { onSubmit: (value: unknown) => void }) {
  const form = useForm<Step3WastewaterReuseValues>({
    defaultValues: {
      pollutants: [
        {
          parameter: 'COD',
          unit: 'mg/L',
          influent: null,
          effluent: null,
          standard: '',
        },
      ],
    },
  });
  const pollutants = useFieldArray({
    control: form.control,
    name: 'pollutants',
  });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <ReportWastewaterPollutantTable
        append={pollutants.append}
        fields={pollutants.fields}
        register={form.register}
        remove={pollutants.remove}
      />
      <button type="submit">Lưu</button>
    </form>
  );
}

describe('ReportWastewaterPollutantTable', () => {
  it('submits pollutant values as numbers and empty cells as null', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Đầu vào của COD'), '450.5');
    await user.click(screen.getByRole('button', { name: 'Lưu' }));

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      pollutants: [{ influent: 450.5, effluent: null }],
    });
  });

  it('adds a new row with empty pollutant values', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: /Thêm chỉ tiêu/ }));
    await user.click(screen.getByRole('button', { name: 'Lưu' }));

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      pollutants: [{}, { influent: null, effluent: null }],
    });
  });
});
