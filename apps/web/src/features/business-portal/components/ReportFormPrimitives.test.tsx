import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportCheckboxGroup, ReportFieldStack } from './ReportFormPrimitives';

const options = [
  { label: 'Tái sử dụng', value: 'reuse' },
  { label: 'Tái chế', value: 'recycle' },
  { label: 'Xử lý khác', value: 'other' },
];

describe('ReportCheckboxGroup', () => {
  it('reflects selected values and emits immutable toggle results', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ReportCheckboxGroup
        label="Biện pháp xử lý"
        onChange={onChange}
        options={options}
        value={['reuse']}
      />,
    );

    expect(screen.getByRole('checkbox', { name: 'Tái sử dụng' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Tái chế' })).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Tái chế' }));
    expect(onChange).toHaveBeenLastCalledWith(['reuse', 'recycle']);

    await user.click(screen.getByRole('checkbox', { name: 'Tái sử dụng' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

describe('ReportFieldStack', () => {
  it('provides the shared field spacing layout', () => {
    render(
      <ReportFieldStack>
        <span>Label</span>
        <span>Input</span>
      </ReportFieldStack>,
    );

    expect(screen.getByText('Label').parentElement).toHaveClass('space-y-2');
  });
});
