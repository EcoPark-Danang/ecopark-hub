import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ModulePlaceholder } from './ModulePlaceholder';

describe('ModulePlaceholder', () => {
  it('explains that the selected module is still being completed', () => {
    render(
      <ModulePlaceholder
        description="Khu vực này sẽ tổng hợp dữ liệu khu công nghiệp."
        sectionLabel="Admin"
        title="Khu công nghiệp"
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Khu công nghiệp' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tính năng đang được hoàn thiện'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Khu vực này sẽ tổng hợp dữ liệu khu công nghiệp.'),
    ).toBeInTheDocument();
  });
});
