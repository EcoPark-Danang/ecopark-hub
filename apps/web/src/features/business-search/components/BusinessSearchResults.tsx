'use client';

import { useMemo } from 'react';

import { SearchX } from 'lucide-react';

import { DataTable, DataTablePagination } from '@/components/shared/data-table';
import type { DataTableColumn } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { OffsetPaginationMeta } from '@/types/pagination';

import {
  BUSINESS_KIND_LABELS,
  SEARCH_STATUS_CLASSES,
  SEARCH_STATUS_LABELS,
  WASTE_SOURCE_OPTIONS,
} from '../constants';
import { formatTonnes } from '../filtering';
import type { BusinessSearchResult } from '../types';

type BusinessSearchResultsProps = {
  query: string;
  onQueryChange: (query: string) => void;
  activeFilters: readonly string[];
  items: readonly BusinessSearchResult[];
  pagination: OffsetPaginationMeta;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
};

const HEADER_CLASS =
  'text-xs font-bold whitespace-normal text-muted-foreground';
const CELL_CLASS = 'py-3.5 align-middle whitespace-normal';

function wasteSourceSummary(item: BusinessSearchResult) {
  return WASTE_SOURCE_OPTIONS.filter((option) =>
    item.wasteSources.includes(option.value),
  )
    .map((option) => option.shortLabel)
    .join(' · ');
}

function AlertSummary({ item }: { item: BusinessSearchResult }) {
  if (item.exceededIndicatorCount > 0) {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <span aria-hidden className="size-2 shrink-0 rounded-full bg-red-500" />
        {item.exceededIndicatorCount} chỉ tiêu vượt ngưỡng
      </span>
    );
  }

  if (item.unreadCommentCount > 0) {
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-[#006948] dark:text-emerald-300">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full bg-emerald-600"
        />
        {item.unreadCommentCount} góp ý mới
      </span>
    );
  }

  return (
    <span className="text-muted-foreground">
      <span aria-hidden>—</span>
      <span className="sr-only">Không có cảnh báo</span>
    </span>
  );
}

export function BusinessSearchResults({
  query,
  onQueryChange,
  activeFilters,
  items,
  pagination,
  onPageChange,
  onLimitChange,
}: BusinessSearchResultsProps) {
  const columns = useMemo<DataTableColumn<BusinessSearchResult>[]>(
    () => [
      {
        id: 'business',
        header: 'Doanh nghiệp',
        headerClassName: `${HEADER_CLASS} min-w-[180px] pl-4`,
        className: `${CELL_CLASS} pl-4`,
        cell: (item) => (
          <div>
            <p className="font-semibold text-foreground">{item.name}</p>
            <p className="text-xs font-medium text-muted-foreground">
              MST {item.taxCode}
            </p>
          </div>
        ),
      },
      {
        id: 'kind',
        header: 'Loại',
        headerClassName: `${HEADER_CLASS} w-24`,
        className: CELL_CLASS,
        cell: (item) => (
          <Badge
            className="rounded border-border bg-muted text-muted-foreground"
            variant="outline"
          >
            {BUSINESS_KIND_LABELS[item.kind]}
          </Badge>
        ),
      },
      {
        id: 'zone',
        header: 'KCN / phân khu',
        headerClassName: `${HEADER_CLASS} w-24`,
        className: CELL_CLASS,
        cell: (item) => <span className="text-foreground">{item.zone}</span>,
      },
      {
        id: 'industry',
        header: 'Ngành nghề',
        headerClassName: `${HEADER_CLASS} w-24`,
        className: CELL_CLASS,
        cell: (item) => (
          <span className="text-foreground">{item.industry}</span>
        ),
      },
      {
        id: 'wasteSources',
        header: 'Nguồn thải',
        headerClassName: `${HEADER_CLASS} w-28`,
        className: `${CELL_CLASS} text-muted-foreground`,
        cell: wasteSourceSummary,
      },
      {
        id: 'totalWaste',
        header: (
          <>
            Tổng thải
            <br />
            <span className="font-medium">(tấn/năm)</span>
          </>
        ),
        align: 'right',
        headerClassName: `${HEADER_CLASS} w-20`,
        className: `${CELL_CLASS} font-semibold text-foreground tabular-nums`,
        cell: (item) => formatTonnes(item.totalWasteTonnes),
      },
      {
        id: 'status',
        header: 'Trạng thái BC',
        headerClassName: `${HEADER_CLASS} w-32`,
        className: CELL_CLASS,
        cell: (item) => (
          <Badge
            className={`rounded whitespace-normal ${SEARCH_STATUS_CLASSES[item.reportStatus]}`}
            variant="outline"
          >
            {SEARCH_STATUS_LABELS[item.reportStatus]}
          </Badge>
        ),
      },
      {
        id: 'alerts',
        header: 'Cảnh báo',
        headerClassName: `${HEADER_CLASS} min-w-[140px] pr-4`,
        className: `${CELL_CLASS} pr-4`,
        cell: (item) => <AlertSummary item={item} />,
      },
    ],
    [],
  );

  return (
    <div className="flex min-w-0 flex-col gap-4 bg-background p-4 sm:p-6 lg:border-l">
      <Input
        aria-label="Tìm doanh nghiệp"
        className="bg-card"
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Tìm theo tên doanh nghiệp, mã số thuế, mã báo cáo"
        type="search"
        value={query}
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Đang lọc:
        </span>
        {activeFilters.map((label) => (
          <span
            className="rounded-md border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground"
            key={label}
          >
            {label}
          </span>
        ))}
      </div>

      <DataTable
        className="rounded-lg shadow-none [&_thead]:bg-background"
        columns={columns}
        data={[...items]}
        emptyDescription="Thử bỏ bớt bộ lọc hoặc đổi từ khóa tìm kiếm."
        emptyIcon={SearchX}
        emptyTitle="Không tìm thấy doanh nghiệp phù hợp"
      />

      <DataTablePagination
        onLimitChange={onLimitChange}
        onPageChange={onPageChange}
        pagination={pagination}
      />
    </div>
  );
}
