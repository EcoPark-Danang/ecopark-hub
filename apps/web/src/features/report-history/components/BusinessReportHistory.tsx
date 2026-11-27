'use client';

import { useMemo, useState, useTransition } from 'react';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { CalendarDays, Plus, Search } from 'lucide-react';

import type {
  ReportHistoryCounts,
  ReportHistoryListItem,
  ReportHistoryPagination,
  ReportHistoryQuery,
  ReportStatus,
} from '@ecopark-hub/api-contract';

import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, DataTablePagination } from '@/components/shared/data-table';
import type { DataTableColumn } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { reportStepHref } from '@/features/business-portal/report-form-helpers';

import {
  REPORT_HISTORY_STATUS_CLASSES,
  REPORT_HISTORY_STATUS_LABELS,
  REPORT_HISTORY_STATUS_TABS,
} from '../constants';

type HistoryQuery = Pick<
  ReportHistoryQuery,
  'page' | 'limit' | 'status' | 'search'
>;

type BusinessReportHistoryProps = {
  businessName: string;
  businessZoneName: string;
  counts: ReportHistoryCounts;
  items: ReportHistoryListItem[];
  pagination: ReportHistoryPagination;
};

function formatSubmittedAt(value: string | null) {
  if (!value) return '—';

  const date = new Date(value);
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function updateQuery(
  pathname: string,
  searchParams: URLSearchParams,
  router: ReturnType<typeof useRouter>,
  changes: Partial<HistoryQuery>,
) {
  const next = new URLSearchParams(searchParams.toString());

  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === '') next.delete(key);
    else next.set(key, String(value));
  }

  router.push(
    `${pathname}${next.toString() ? `?${next.toString()}` : ''}` as Route,
  );
}

function statusBadge(status: ReportStatus) {
  return (
    <Badge
      className={`rounded-md border px-2.5 py-0.5 font-medium ${REPORT_HISTORY_STATUS_CLASSES[status]}`}
      variant="outline"
    >
      {REPORT_HISTORY_STATUS_LABELS[status]}
    </Badge>
  );
}

export function BusinessReportHistory({
  businessName,
  businessZoneName,
  counts,
  items,
  pagination,
}: BusinessReportHistoryProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [isPending, startTransition] = useTransition();
  const activeStatus = searchParams.get('status') as ReportStatus | null;

  function navigate(changes: Partial<HistoryQuery>) {
    startTransition(() => {
      updateQuery(pathname, searchParams, router, { page: 1, ...changes });
    });
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate({ search: search.trim() || undefined });
  }

  const columns = useMemo<DataTableColumn<ReportHistoryListItem>[]>(
    () => [
      {
        id: 'period',
        header: 'Kỳ báo cáo',
        width: 'min-w-[180px]',
        cell: (item) => (
          <p className="font-semibold text-foreground">{item.period.name}</p>
        ),
      },
      {
        id: 'submissionNumber',
        header: 'Lần nộp',
        align: 'center',
        width: 'min-w-[100px]',
        cell: (item) => (
          <span className="font-medium text-muted-foreground">
            Lần {item.submissionNumber}
          </span>
        ),
      },
      {
        id: 'creator',
        header: 'Người lập',
        width: 'min-w-[180px]',
        cell: (item) => (
          <div>
            <p className="font-medium text-foreground">
              {item.createdBy?.fullName ?? 'Chưa xác định'}
            </p>
            <p className="text-xs text-muted-foreground">Người tạo báo cáo</p>
          </div>
        ),
      },
      {
        id: 'submittedAt',
        header: 'Ngày nộp',
        width: 'min-w-[140px]',
        cell: (item) => (
          <span className="text-sm text-muted-foreground">
            {formatSubmittedAt(item.submittedAt)}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        width: 'min-w-[150px]',
        cell: (item) => statusBadge(item.status),
      },
      {
        id: 'review',
        header: 'Thẩm định',
        width: 'min-w-[190px]',
        cell: (item) => (
          <div>
            <p className="font-medium text-foreground">
              {item.review?.reviewer?.fullName ?? '—'}
            </p>
            <p className="text-xs text-muted-foreground">
              {item.review?.reviewedAt
                ? formatSubmittedAt(item.review.reviewedAt)
                : item.status === 'under_review'
                  ? 'Đang xử lý'
                  : '—'}
            </p>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Thao tác',
        align: 'right',
        width: 'min-w-[150px]',
        cell: (item) =>
          item.status === 'draft' || item.status === 'rejected' ? (
            <Button asChild size="sm" variant="link" className="px-0">
              <Link href={reportStepHref('general-production', item.id)}>
                Tiếp tục lập
              </Link>
            </Button>
          ) : null,
      },
    ],
    [],
  );

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Lịch sử nộp báo cáo"
        description={`${businessName} · ${businessZoneName}`}
        actions={
          <Button asChild className="gap-1.5">
            <Link href="/doanh-nghiep/bao-cao/nop-bao-cao">
              <Plus aria-hidden="true" className="size-4" />
              Lập báo cáo kỳ mới
            </Link>
          </Button>
        }
      />

      <section className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap gap-1 rounded-lg bg-muted p-1"
            role="tablist"
          >
            {REPORT_HISTORY_STATUS_TABS.map((tab) => {
              const isActive = tab.value === (activeStatus ?? undefined);
              return (
                <Button
                  key={tab.label}
                  aria-selected={isActive}
                  className={
                    isActive
                      ? 'bg-background font-semibold text-foreground shadow-sm ring-1 ring-border/70 hover:bg-background hover:text-foreground'
                      : 'text-muted-foreground hover:bg-background/70 hover:text-foreground'
                  }
                  role="tab"
                  size="sm"
                  variant={isActive ? 'outline' : 'ghost'}
                  onClick={() => navigate({ status: tab.value })}
                  disabled={isPending}
                >
                  {tab.label}{' '}
                  <span
                    className={
                      isActive
                        ? 'text-xs font-semibold text-foreground'
                        : 'text-xs text-muted-foreground'
                    }
                  >
                    {counts[tab.countKey]}
                  </span>
                </Button>
              );
            })}
          </div>

          <form className="w-full lg:max-w-xs" onSubmit={handleSearchSubmit}>
            <Input
              aria-label="Tìm kỳ báo cáo"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm kỳ báo cáo..."
              startIcon={<Search />}
            />
          </form>
        </div>

        <DataTable
          className="rounded-none border-0 shadow-none"
          columns={columns}
          data={items}
          emptyDescription="Doanh nghiệp chưa có báo cáo phù hợp với bộ lọc hiện tại."
          emptyTitle="Chưa có lịch sử báo cáo"
          getRowId={(item) => item.id}
          isFetching={isPending}
        />

        <div className="border-t px-4">
          <DataTablePagination
            pagination={pagination}
            onPageChange={(page) => navigate({ page })}
            onLimitChange={(limit) => navigate({ limit })}
            isLoading={isPending}
          />
        </div>
      </section>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarDays aria-hidden="true" className="size-4" />
        Danh sách được sắp xếp theo thời gian cập nhật mới nhất.
      </p>
    </div>
  );
}
