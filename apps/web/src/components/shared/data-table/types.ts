import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import type { OffsetPaginationMeta } from '@/types/pagination';

export type DataTableColumn<TData> = {
  id: string;
  header:
    | ReactNode
    | ((context: {
        isAllSelected?: boolean;
        isSomeSelected?: boolean;
      }) => ReactNode);
  cell: (item: TData, index: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  sortable?: boolean;
  hideOnMobile?: boolean;
};

export type DataTableProps<TData> = {
  data: TData[];
  columns: DataTableColumn<TData>[];
  getRowId?: (item: TData) => string | number;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onRowClick?: (item: TData) => void;
  selectable?: boolean;
  selectedIds?: (string | number)[];
  onToggleSelectAll?: () => void;
  onToggleSelectRow?: (id: string | number) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  emptyAction?: ReactNode;
  skeletonRowCount?: number;
  className?: string;
};

export type DataTablePaginationProps = {
  pagination?: OffsetPaginationMeta | undefined;
  page?: number | undefined;
  limit?: number | undefined;
  total?: number | undefined;
  totalPages?: number | undefined;
  onPageChange: (page: number) => void;
  onLimitChange?: ((limit: number) => void) | undefined;
  pageSizeOptions?: number[] | undefined;
  isLoading?: boolean | undefined;
  className?: string | undefined;
};
