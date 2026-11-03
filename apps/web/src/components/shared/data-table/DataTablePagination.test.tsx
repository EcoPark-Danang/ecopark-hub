import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DataTablePagination } from './DataTablePagination';

describe('DataTablePagination', () => {
  it('renders records range counter accurately', () => {
    render(
      <DataTablePagination
        page={2}
        limit={20}
        total={95}
        totalPages={5}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText('21')).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('95')).toBeInTheDocument();
  });

  it('renders 0 results when total is 0', () => {
    render(
      <DataTablePagination
        page={1}
        limit={20}
        total={0}
        totalPages={0}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText('0 kết quả')).toBeInTheDocument();
  });

  it('disables previous and first page buttons on page 1', () => {
    render(
      <DataTablePagination
        page={1}
        limit={20}
        total={100}
        totalPages={5}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Về trang đầu' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Trang kế tiếp' }),
    ).not.toBeDisabled();
  });

  it('disables next and last page buttons on last page', () => {
    render(
      <DataTablePagination
        page={5}
        limit={20}
        total={100}
        totalPages={5}
        onPageChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Đến trang cuối' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Trang kế tiếp' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Trang trước' }),
    ).not.toBeDisabled();
  });

  it('navigates to next and specific pages on click', async () => {
    const user = userEvent.setup();
    const handlePageChange = vi.fn();

    render(
      <DataTablePagination
        page={2}
        limit={20}
        total={100}
        totalPages={5}
        onPageChange={handlePageChange}
      />,
    );

    // Click next page
    await user.click(screen.getByRole('button', { name: 'Trang kế tiếp' }));
    expect(handlePageChange).toHaveBeenCalledWith(3);

    // Click page 4
    await user.click(screen.getByRole('button', { name: 'Trang 4' }));
    expect(handlePageChange).toHaveBeenCalledWith(4);
  });

  it('allows changing page size via select dropdown', async () => {
    const user = userEvent.setup();
    const handleLimitChange = vi.fn();

    render(
      <DataTablePagination
        page={1}
        limit={20}
        total={100}
        totalPages={5}
        onPageChange={vi.fn()}
        onLimitChange={handleLimitChange}
      />,
    );

    const select = screen.getByRole('combobox', {
      name: 'Số dòng trên mỗi trang',
    });
    await user.click(select);
    await user.click(screen.getByRole('option', { name: '50' }));

    expect(handleLimitChange).toHaveBeenCalledWith(50);
  });

  it('disables navigation and marks the only page as current when there is one page', () => {
    render(
      <DataTablePagination
        page={1}
        limit={20}
        total={5}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Về trang đầu' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Trang trước' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Trang kế tiếp' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Đến trang cuối' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Trang 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
