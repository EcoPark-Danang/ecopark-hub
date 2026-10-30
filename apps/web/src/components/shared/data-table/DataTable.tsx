'use client';

import { useEffect, useRef } from 'react';

import { AlertCircle, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { DataTableEmptyState } from './DataTableEmptyState';
import { DataTableSkeleton } from './DataTableSkeleton';
import type { DataTableProps } from './types';

export function DataTable<TData>({
  data,
  columns,
  getRowId = (item: TData) =>
    (item as unknown as { id?: string | number }).id ?? JSON.stringify(item),
  isLoading = false,
  isFetching = false,
  isError = false,
  errorMessage = 'Đã xảy ra lỗi khi tải dữ liệu.',
  onRetry,
  onRowClick,
  selectable = false,
  selectedIds = [],
  onToggleSelectAll,
  onToggleSelectRow,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  emptyAction,
  skeletonRowCount = 5,
  className = '',
}: DataTableProps<TData>) {
  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const allSelected = data.length > 0 && selectedIds.length === data.length;
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < data.length;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  // Loading initial state
  if (isLoading) {
    return (
      <DataTableSkeleton
        columns={columns}
        rowCount={skeletonRowCount}
        selectable={selectable}
      />
    );
  }

  // Error state
  if (isError) {
    return (
      <div
        data-testid="data-table-error"
        className="flex flex-col items-center justify-center rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center text-destructive"
      >
        <AlertCircle className="size-8 mb-2" />
        <p className="font-semibold">{errorMessage}</p>
        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="mt-3 gap-1.5"
          >
            <RefreshCw className="size-3.5" /> Thử lại
          </Button>
        ) : null}
      </div>
    );
  }

  // Empty data state
  if (data.length === 0) {
    return (
      <DataTableEmptyState
        title={emptyTitle}
        description={emptyDescription}
        icon={emptyIcon}
        action={emptyAction}
      />
    );
  }

  return (
    <div
      data-testid="data-table-container"
      className={`relative overflow-hidden rounded-xl border bg-card shadow-xs transition-opacity ${className}`}
    >
      {/* Background fetching indicator (non-blocking) */}
      {isFetching ? (
        <div
          data-testid="data-table-fetching-bar"
          className="absolute top-0 left-0 right-0 h-0.5 bg-primary/80 animate-pulse z-10"
        />
      ) : null}

      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              {selectable ? (
                <TableHead className="w-12 text-center">
                  <input
                    ref={headerCheckboxRef}
                    type="checkbox"
                    aria-label="Chọn tất cả hàng"
                    checked={allSelected}
                    onChange={onToggleSelectAll}
                    className="size-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                  />
                </TableHead>
              ) : null}

              {columns.map((col) => {
                const alignClass =
                  col.align === 'center'
                    ? 'text-center'
                    : col.align === 'right'
                      ? 'text-right'
                      : 'text-left';

                return (
                  <TableHead
                    key={col.id}
                    className={`${col.headerClassName ?? col.width ?? ''} ${alignClass} ${
                      col.hideOnMobile ? 'hidden md:table-cell' : ''
                    }`}
                  >
                    {typeof col.header === 'function'
                      ? col.header({
                          isAllSelected: allSelected,
                          isSomeSelected: someSelected,
                        })
                      : col.header}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>

          <TableBody>
            {data.map((item, index) => {
              const rowId = getRowId(item);
              const isSelected = selectedIds.includes(rowId);
              const isClickable = Boolean(onRowClick);

              return (
                <TableRow
                  key={String(rowId)}
                  data-state={isSelected ? 'selected' : undefined}
                  className={`transition-colors ${
                    isClickable ? 'cursor-pointer hover:bg-muted/40 group' : ''
                  }`}
                  onClick={() => {
                    if (onRowClick) {
                      onRowClick(item);
                    }
                  }}
                >
                  {selectable ? (
                    <TableCell
                      className="w-12 text-center"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Chọn hàng ${rowId}`}
                        checked={isSelected}
                        onChange={() => {
                          if (onToggleSelectRow) {
                            onToggleSelectRow(rowId);
                          }
                        }}
                        className="size-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                      />
                    </TableCell>
                  ) : null}

                  {columns.map((col) => {
                    const alignClass =
                      col.align === 'center'
                        ? 'text-center'
                        : col.align === 'right'
                          ? 'text-right'
                          : 'text-left';

                    return (
                      <TableCell
                        key={`${col.id}-${String(rowId)}`}
                        className={`${col.className ?? ''} ${alignClass} ${
                          col.hideOnMobile ? 'hidden md:table-cell' : ''
                        }`}
                      >
                        {col.cell(item, index)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
