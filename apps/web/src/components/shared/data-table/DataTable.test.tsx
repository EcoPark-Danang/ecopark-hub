import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DataTable } from './DataTable';
import type { DataTableColumn } from './types';

type TestUser = {
  id: number;
  name: string;
  email: string;
};

const testColumns: DataTableColumn<TestUser>[] = [
  {
    id: 'name',
    header: 'Họ tên',
    cell: (item) => <span data-testid="cell-name">{item.name}</span>,
  },
  {
    id: 'email',
    header: 'Email',
    cell: (item) => <span data-testid="cell-email">{item.email}</span>,
  },
];

const mockData: TestUser[] = [
  { id: 1, name: 'Nguyễn Văn A', email: 'a@ecopark.local' },
  { id: 2, name: 'Trần Thị B', email: 'b@ecopark.local' },
];

describe('DataTable', () => {
  it('renders table headers and data rows correctly', () => {
    render(<DataTable data={mockData} columns={testColumns} />);

    expect(screen.getByText('Họ tên')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();

    expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();
    expect(screen.getByText('Trần Thị B')).toBeInTheDocument();
  });

  it('renders loading skeleton when isLoading is true', () => {
    render(
      <DataTable data={mockData} columns={testColumns} isLoading={true} />,
    );

    expect(screen.getByTestId('data-table-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('Nguyễn Văn A')).not.toBeInTheDocument();
  });

  it('renders empty state when data array is empty', () => {
    render(
      <DataTable
        data={[]}
        columns={testColumns}
        emptyTitle="Chưa có người dùng"
        emptyDescription="Vui lòng thêm người dùng mới."
      />,
    );

    expect(screen.getByTestId('data-table-empty')).toBeInTheDocument();
    expect(screen.getByText('Chưa có người dùng')).toBeInTheDocument();
    expect(
      screen.getByText('Vui lòng thêm người dùng mới.'),
    ).toBeInTheDocument();
  });

  it('renders error state when isError is true and calls onRetry when clicked', async () => {
    const user = userEvent.setup();
    const handleRetry = vi.fn();

    render(
      <DataTable
        data={mockData}
        columns={testColumns}
        isError={true}
        errorMessage="Không thể kết nối"
        onRetry={handleRetry}
      />,
    );

    expect(screen.getByTestId('data-table-error')).toBeInTheDocument();
    expect(screen.getByText('Không thể kết nối')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /thử lại/i });
    await user.click(retryBtn);

    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('triggers onRowClick when a row is clicked', async () => {
    const user = userEvent.setup();
    const handleRowClick = vi.fn();

    render(
      <DataTable
        data={mockData}
        columns={testColumns}
        onRowClick={handleRowClick}
      />,
    );

    const firstRowText = screen.getByText('Nguyễn Văn A');
    await user.click(firstRowText);

    expect(handleRowClick).toHaveBeenCalledWith(mockData[0]);
  });

  it('handles row selection and select all correctly', async () => {
    const user = userEvent.setup();
    const handleToggleSelectAll = vi.fn();
    const handleToggleSelectRow = vi.fn();

    render(
      <DataTable
        data={mockData}
        columns={testColumns}
        selectable={true}
        selectedIds={[1]}
        onToggleSelectAll={handleToggleSelectAll}
        onToggleSelectRow={handleToggleSelectRow}
      />,
    );

    // Checkbox select all
    const selectAllCheckbox = screen.getByRole('checkbox', {
      name: 'Chọn tất cả hàng',
    });
    await user.click(selectAllCheckbox);
    expect(handleToggleSelectAll).toHaveBeenCalledTimes(1);

    // Row checkbox
    const row2Checkbox = screen.getByRole('checkbox', {
      name: 'Chọn hàng 2',
    });
    await user.click(row2Checkbox);
    expect(handleToggleSelectRow).toHaveBeenCalledWith(2);
  });
});
