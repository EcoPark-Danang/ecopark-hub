import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ReportTableHead } from './ReportTableHead';

describe('ReportTableHead', () => {
  it('renders column labels and an empty action column', () => {
    render(
      <table>
        <ReportTableHead
          columns={[
            { id: 'name', label: 'Tên loại chất thải' },
            { id: 'amount', label: 'Khối lượng' },
            { id: 'actions' },
          ]}
        />
      </table>,
    );

    expect(
      screen.getByRole('columnheader', { name: 'Tên loại chất thải' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Khối lượng' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
  });
});
