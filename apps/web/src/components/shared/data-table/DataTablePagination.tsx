'use client';

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import type { DataTablePaginationProps } from './types';

function getPaginationRange(currentPage: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, '...', totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [
      1,
      '...',
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    '...',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    '...',
    totalPages,
  ];
}

export function DataTablePagination({
  pagination,
  page: propPage,
  limit: propLimit,
  total: propTotal,
  totalPages: propTotalPages,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50, 100],
  isLoading = false,
  className = '',
}: DataTablePaginationProps) {
  const currentPage = pagination?.page ?? propPage ?? 1;
  const currentLimit = pagination?.limit ?? propLimit ?? 20;
  const totalItems = pagination?.total ?? propTotal ?? 0;
  const totalPages =
    pagination?.totalPages ??
    propTotalPages ??
    (totalItems === 0 ? 0 : Math.ceil(totalItems / currentLimit));

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * currentLimit + 1;
  const endItem = Math.min(totalItems, currentPage * currentLimit);

  const canGoPrevious = currentPage > 1 && !isLoading;
  const canGoNext = currentPage < totalPages && !isLoading;

  const paginationRange = getPaginationRange(currentPage, totalPages);

  return (
    <div
      data-testid="data-table-pagination"
      className={`flex flex-col items-center justify-between gap-4 py-3 sm:flex-row ${className}`}
    >
      {/* Total records counter */}
      <div className="text-sm text-muted-foreground">
        {totalItems > 0 ? (
          <span>
            Hiển thị{' '}
            <span className="font-medium text-foreground">{startItem}</span> -{' '}
            <span className="font-medium text-foreground">{endItem}</span> trong
            tổng số{' '}
            <span className="font-medium text-foreground">{totalItems}</span>{' '}
            kết quả
          </span>
        ) : (
          <span>0 kết quả</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 sm:gap-6">
        {/* Page size selector */}
        {onLimitChange ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Số dòng / trang:
            </span>
            <Select
              value={String(currentLimit)}
              disabled={isLoading}
              onValueChange={(value) => onLimitChange(Number(value))}
            >
              <SelectTrigger
                aria-label="Số dòng trên mỗi trang"
                className="h-8 w-auto min-w-16 px-2.5 pr-8 text-xs font-medium focus:ring-1 focus:ring-primary [&>svg]:!right-2"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        {/* Mobile Page indicator */}
        <div className="flex items-center gap-1 sm:hidden text-sm text-muted-foreground">
          Trang{' '}
          <span className="font-medium text-foreground">{currentPage}</span> /{' '}
          <span className="font-medium text-foreground">{totalPages || 1}</span>
        </div>

        {/* Navigation controls */}
        <div className="flex items-center gap-1">
          {/* First Page */}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Về trang đầu"
            disabled={!canGoPrevious}
            onClick={() => onPageChange(1)}
            className="hidden sm:inline-flex"
          >
            <ChevronsLeft className="size-4" />
          </Button>

          {/* Previous Page */}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Trang trước"
            disabled={!canGoPrevious}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <ChevronLeft className="size-4" />
          </Button>

          {/* Numbered Page Buttons (Desktop) */}
          <div className="hidden sm:flex items-center gap-1">
            {paginationRange.map((item, idx) => {
              if (item === '...') {
                return (
                  <span
                    key={`ellipsis-${idx}`}
                    className="flex size-8 select-none items-center justify-center text-sm text-muted-foreground"
                  >
                    …
                  </span>
                );
              }

              const pageNum = Number(item);
              const isActive = pageNum === currentPage;

              return (
                <Button
                  key={`page-${pageNum}`}
                  type="button"
                  size="sm"
                  variant={isActive ? 'default' : 'outline'}
                  aria-label={`Trang ${pageNum}`}
                  aria-current={isActive ? 'page' : undefined}
                  disabled={isLoading}
                  onClick={() => onPageChange(pageNum)}
                  className={`size-8 p-0 text-xs ${
                    isActive
                      ? 'font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>

          {/* Next Page */}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Trang kế tiếp"
            disabled={!canGoNext}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <ChevronRight className="size-4" />
          </Button>

          {/* Last Page */}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Đến trang cuối"
            disabled={!canGoNext}
            onClick={() => onPageChange(totalPages)}
            className="hidden sm:inline-flex"
          >
            <ChevronsRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
