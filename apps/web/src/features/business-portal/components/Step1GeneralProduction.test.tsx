import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Step1GeneralProduction } from './Step1GeneralProduction';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe('Step1GeneralProduction', () => {
  it.each(['2.5', '25000.12'])(
    'accepts a decimal plant capacity of %s',
    async (value) => {
      const user = userEvent.setup();
      render(<Step1GeneralProduction />);
      const input = screen.getByLabelText('Giá trị công suất nhà máy');

      await user.clear(input);
      await user.type(input, value);

      expect(input).toBeValid();
    },
  );

  it('rejects more than two decimal places', async () => {
    const user = userEvent.setup();
    render(<Step1GeneralProduction />);
    const input = screen.getByLabelText('Giá trị công suất nhà máy');

    await user.clear(input);
    await user.type(input, '2.123');

    expect(input).toBeInvalid();
  });
});
