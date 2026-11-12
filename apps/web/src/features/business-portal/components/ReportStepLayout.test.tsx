import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ReportStepForm } from './ReportStepLayout';

describe('ReportStepLayout', () => {
  it('keeps the default form layout and forwards submit events', async () => {
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
    });

    render(
      <ReportStepForm onSubmit={onSubmit}>
        <button type="submit">Lưu</button>
      </ReportStepForm>,
    );

    const form = screen.getByRole('button', { name: 'Lưu' }).closest('form');
    expect(form).toHaveClass('mx-auto', 'max-w-3xl', 'space-y-6');

    form?.requestSubmit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
