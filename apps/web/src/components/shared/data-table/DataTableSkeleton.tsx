'use client';

import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import type { DataTableColumn } from './types';

type DataTableSkeletonProps<TData> = {
  columns: DataTableColumn<TData>[];
  rowCount?: number;
  selectable?: boolean;
};

export function DataTableSkeleton<TData>({
  columns,
  rowCount = 5,
  selectable = false,
}: DataTableSkeletonProps<TData>) {
  return (
    <div
      data-testid="data-table-skeleton"
      className="overflow-hidden rounded-xl border bg-card shadow-xs"
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              {selectable ? (
                <TableHead className="w-12 text-center">
                  <Skeleton className="mx-auto size-4 rounded" />
                </TableHead>
              ) : null}
              {columns.map((col) => (
                <TableHead
                  key={`skeleton-head-${col.id}`}
                  className={`${col.headerClassName ?? col.width ?? ''} ${
                    col.hideOnMobile ? 'hidden md:table-cell' : ''
                  }`}
                >
                  <Skeleton className="h-4 w-24" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rowCount }).map((_, rowIndex) => (
              <TableRow key={`skeleton-row-${rowIndex}`}>
                {selectable ? (
                  <TableCell className="w-12 text-center">
                    <Skeleton className="mx-auto size-4 rounded" />
                  </TableCell>
                ) : null}
                {columns.map((col) => (
                  <TableCell
                    key={`skeleton-cell-${col.id}-${rowIndex}`}
                    className={`${col.className ?? ''} ${
                      col.hideOnMobile ? 'hidden md:table-cell' : ''
                    }`}
                  >
                    <Skeleton className="h-5 w-full max-w-[80%]" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
