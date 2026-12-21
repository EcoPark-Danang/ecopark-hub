import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { SAMPLE_BUSINESSES } from '../sample-data';
import { BusinessSearch } from './BusinessSearch';

function resultRows() {
  // First row is the table header.
  return screen.getAllByRole('row').slice(1);
}

function paginationSummary() {
  return (screen.getByTestId('data-table-pagination').textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

// 45 rows: enough for three pages at the shared default of 20 per page.
const MANY_BUSINESSES = Array.from({ length: 45 }, (_, index) => ({
  ...SAMPLE_BUSINESSES[index % SAMPLE_BUSINESSES.length]!,
  id: `many-${index}`,
}));

describe('BusinessSearch', () => {
  it('renders the first page of results with the default filter pills', () => {
    render(<BusinessSearch />);

    expect(
      screen.getByRole('heading', { name: 'Tìm kiếm doanh nghiệp' }),
    ).toBeInTheDocument();
    expect(resultRows()).toHaveLength(12);
    expect(paginationSummary()).toContain(
      'Hiển thị 1 - 12 trong tổng số 12 kết quả',
    );
    expect(screen.getByText('Trong nước / FDI: Tất cả')).toBeInTheDocument();
    expect(screen.getByText('Theo kỳ: Năm 2026')).toBeInTheDocument();
    expect(screen.getByText('2 chỉ tiêu vượt ngưỡng')).toBeInTheDocument();
  });

  it('pages through the results with the shared 20-row default', async () => {
    const user = userEvent.setup();
    render(<BusinessSearch businesses={MANY_BUSINESSES} />);

    expect(resultRows()).toHaveLength(20);
    expect(paginationSummary()).toContain(
      'Hiển thị 1 - 20 trong tổng số 45 kết quả',
    );

    await user.click(screen.getByRole('button', { name: 'Trang 3' }));

    expect(resultRows()).toHaveLength(5);
    expect(paginationSummary()).toContain(
      'Hiển thị 41 - 45 trong tổng số 45 kết quả',
    );
    expect(
      screen.getByRole('button', { name: 'Trang kế tiếp' }),
    ).toBeDisabled();
  });

  it('returns to the first page when the query changes', async () => {
    const user = userEvent.setup();
    render(<BusinessSearch businesses={MANY_BUSINESSES} />);

    await user.click(screen.getByRole('button', { name: 'Trang 2' }));
    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm doanh nghiệp' }),
      'sao mai',
    );

    expect(screen.getByRole('button', { name: 'Trang 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(paginationSummary()).toContain(
      'Hiển thị 1 - 4 trong tổng số 4 kết quả',
    );
  });

  it('searches immediately as the user types', async () => {
    const user = userEvent.setup();
    render(<BusinessSearch />);

    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm doanh nghiệp' }),
      'sao mai',
    );

    const rows = resultRows();
    expect(rows).toHaveLength(1);
    expect(
      within(rows[0] as HTMLElement).getByText('Cty CP Điện tử Sao Mai'),
    ).toBeInTheDocument();
  });

  it('applies sidebar filters only after submitting, and resets them', async () => {
    const user = userEvent.setup();
    render(<BusinessSearch />);

    await user.click(screen.getByRole('button', { name: 'FDI' }));
    await user.click(screen.getByRole('checkbox', { name: 'Khí thải' }));
    expect(paginationSummary()).toContain('trong tổng số 12 kết quả');

    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));

    expect(paginationSummary()).toContain(
      'Hiển thị 1 - 2 trong tổng số 2 kết quả',
    );
    expect(screen.getByText('Trong nước / FDI: FDI')).toBeInTheDocument();
    expect(screen.getByText('Nguồn thải: Khí')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Đặt lại' }));

    expect(paginationSummary()).toContain('trong tổng số 12 kết quả');
    expect(
      screen.getByRole('checkbox', { name: 'Khí thải' }),
    ).not.toBeChecked();
  });

  it('adds and removes industry chips from the picker', async () => {
    const user = userEvent.setup();
    render(<BusinessSearch />);

    await user.type(
      screen.getByRole('combobox', { name: 'Ngành nghề' }),
      'co khi{Enter}',
    );
    expect(
      screen.getByRole('button', { name: 'Xóa Cơ khí' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(screen.getByText('Ngành nghề: Cơ khí')).toBeInTheDocument();
    expect(resultRows()).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Xóa Cơ khí' }));
    expect(
      screen.queryByRole('button', { name: 'Xóa Cơ khí' }),
    ).not.toBeInTheDocument();
  });

  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup();
    render(<BusinessSearch />);

    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm doanh nghiệp' }),
      'không tồn tại',
    );

    expect(
      screen.getByText('Không tìm thấy doanh nghiệp phù hợp'),
    ).toBeInTheDocument();
    expect(paginationSummary()).toContain('0 kết quả');
  });
});
