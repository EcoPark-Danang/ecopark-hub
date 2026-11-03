import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

function renderSelect(props?: { disabled?: boolean; invalid?: boolean }) {
  return render(
    <Select defaultValue="business">
      <SelectTrigger
        aria-invalid={props?.invalid}
        aria-label="Vai trò"
        disabled={props?.disabled}
      >
        <SelectValue placeholder="Chọn vai trò" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="business">Doanh nghiệp</SelectItem>
        <SelectItem value="staff">Cán bộ quản lý</SelectItem>
      </SelectContent>
    </Select>,
  );
}

describe('Select', () => {
  it('opens and selects an item', async () => {
    const user = userEvent.setup();
    renderSelect();

    await user.click(screen.getByRole('combobox', { name: 'Vai trò' }));
    expect(
      screen.getByRole('option', { name: 'Cán bộ quản lý' }),
    ).toBeVisible();

    await user.click(screen.getByRole('option', { name: 'Cán bộ quản lý' }));
    expect(screen.getByRole('combobox', { name: 'Vai trò' })).toHaveTextContent(
      'Cán bộ quản lý',
    );
  });

  it('supports keyboard selection', async () => {
    const user = userEvent.setup();
    renderSelect();
    const trigger = screen.getByRole('combobox', { name: 'Vai trò' });

    trigger.focus();
    await user.keyboard('{Enter}{ArrowDown}{Enter}');

    expect(trigger).toHaveTextContent('Cán bộ quản lý');
  });

  it('exposes disabled and invalid states', () => {
    renderSelect({ disabled: true, invalid: true });
    const trigger = screen.getByRole('combobox', { name: 'Vai trò' });

    expect(trigger).toBeDisabled();
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
  });

  it('does not open when disabled', () => {
    renderSelect({ disabled: true });
    fireEvent.click(screen.getByRole('combobox', { name: 'Vai trò' }));

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
