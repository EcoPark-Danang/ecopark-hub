'use client';

import { useState } from 'react';

import {
  CalendarRange,
  ClipboardList,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shared/PageHeader';
import {
  DataTable,
  DataTablePagination,
  useDataTablePagination,
} from '@/components/shared/data-table';
import type { DataTableColumn } from '@/components/shared/data-table';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import {
  REPORTING_CYCLE_CONFIG,
  REPORTING_PERIOD_STATUS_CONFIG,
  REPORTING_PERIOD_STATUS_FILTERS,
} from '../constants';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  useReportPeriodMutations,
  useReportPeriodStats,
  useReportPeriods,
} from '../hooks/useReportPeriods';
import type { ReportPeriod, ReportingPeriodStatusFilter } from '../types';
import { describePeriodError, formatDate, toVietnamDate } from '../utils';
import { ArchiveReportingPeriodDialog } from './ArchiveReportingPeriodDialog';
import { CreateReportingPeriodDialog } from './CreateReportingPeriodDialog';
import { DeleteReportingPeriodDialog } from './DeleteReportingPeriodDialog';
import { EditReportingPeriodDialog } from './EditReportingPeriodDialog';
import { GenerateAnnualReportingPeriodsDialog } from './GenerateAnnualReportingPeriodsDialog';

type ActiveDialog =
  | { type: 'annual' | 'create' }
  | { type: 'edit' | 'archive' | 'delete'; period: ReportPeriod }
  | null;

function SummaryMetric({
  label,
  value,
  unit,
}: {
  label: string;
  value: number | undefined;
  unit: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-2 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="flex items-baseline gap-1.5">
        <span className="text-4xl font-bold tracking-tight text-foreground">
          {value === undefined ? '--' : String(value).padStart(2, '0')}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </p>
    </div>
  );
}

export function ReportingPeriodManagement() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReportingPeriodStatusFilter>('all');
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const { page, limit, setPage, setLimit, resetPage } = useDataTablePagination({
    defaultLimit: 10,
  });
  const debouncedSearch = useDebouncedValue(search.trim());

  const { data, isLoading, isError, isFetching, refetch } = useReportPeriods({
    search: debouncedSearch || undefined,
    status: status === 'all' ? undefined : status,
    page,
    limit,
  });
  const { data: stats } = useReportPeriodStats({});
  const { unarchive } = useReportPeriodMutations();

  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null);
  };

  const handleUnarchive = async (period: ReportPeriod) => {
    try {
      await unarchive.mutateAsync(period.id);
      toast.success(`Đã bỏ lưu trữ kỳ báo cáo "${period.name}".`);
    } catch (error) {
      toast.error('Không thể bỏ lưu trữ kỳ báo cáo.', {
        description: describePeriodError(error).message,
      });
    }
  };

  const columns: DataTableColumn<ReportPeriod>[] = [
    {
      id: 'name',
      header: 'Tên kỳ báo cáo',
      cell: (period) => (
        <span className="text-[15px] font-semibold text-foreground">
          {period.name}
        </span>
      ),
      width: 'min-w-[240px]',
    },
    {
      id: 'cycleType',
      header: 'Loại chu kỳ',
      cell: (period) => {
        const config = REPORTING_CYCLE_CONFIG[period.cycleType];
        return (
          <span
            className={cn(
              'inline-flex items-center rounded border px-2.5 py-1 text-xs font-medium',
              config.className,
            )}
          >
            {config.label}
          </span>
        );
      },
      width: 'min-w-[190px]',
    },
    {
      id: 'startDate',
      header: 'Ngày bắt đầu',
      cell: (period) => (
        <span className="text-xs font-medium">
          {formatDate(period.startDate)}
        </span>
      ),
      width: 'min-w-[120px]',
    },
    {
      id: 'endDate',
      header: 'Ngày kết thúc',
      cell: (period) => (
        <span className="text-xs font-medium">
          {formatDate(period.endDate)}
        </span>
      ),
      width: 'min-w-[120px]',
    },
    {
      id: 'deadline',
      header: 'Hạn nộp',
      cell: (period) => {
        const deadline = toVietnamDate(period.submissionDeadline);
        return (
          <span className="text-xs font-medium">
            {deadline ? formatDate(deadline) : '—'}
          </span>
        );
      },
      width: 'min-w-[120px]',
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: (period) => {
        const config = REPORTING_PERIOD_STATUS_CONFIG[period.status];
        return (
          <span
            className={cn(
              'inline-flex items-center rounded border px-2.5 py-1 text-xs font-medium',
              config.className,
            )}
          >
            {config.label}
          </span>
        );
      },
      width: 'min-w-[150px]',
    },
    {
      id: 'actions',
      header: 'Thao tác',
      align: 'right',
      cell: (period) => {
        const { permissions } = period;
        return (
          <div className="flex items-center justify-end gap-2">
            <Button
              size="xs"
              variant="ghost"
              className="font-semibold text-primary hover:text-primary"
              aria-label={`Chỉnh sửa ${period.name}`}
              disabled={!permissions.canEditSchedule && !permissions.canArchive}
              onClick={() => setDialog({ type: 'edit', period })}
            >
              Chỉnh sửa
            </Button>
            <span aria-hidden="true" className="text-border">
              |
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  className="text-muted-foreground"
                  aria-label={`Thao tác khác cho ${period.name}`}
                >
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {permissions.canUnarchive ? (
                  <DropdownMenuItem
                    onSelect={() => void handleUnarchive(period)}
                  >
                    Bỏ lưu trữ
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    disabled={!permissions.canArchive}
                    onSelect={() => setDialog({ type: 'archive', period })}
                  >
                    Lưu trữ
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  variant="destructive"
                  disabled={!permissions.canDelete}
                  onSelect={() => setDialog({ type: 'delete', period })}
                >
                  Xóa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
      width: 'min-w-[150px]',
    },
  ];

  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        title="Quản Lý Kỳ Báo Cáo"
        description="Thiết lập, theo dõi và quản lý lịch biểu thu thập dữ liệu hiện trạng sinh thái công nghiệp của các doanh nghiệp."
        actions={
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="gap-2 bg-card"
              onClick={() => setDialog({ type: 'annual' })}
            >
              <CalendarRange className="size-4" />
              <span>Tạo Kỳ Báo Cáo Theo Năm</span>
            </Button>
            <Button
              className="gap-2"
              onClick={() => setDialog({ type: 'create' })}
            >
              <Plus className="size-4" />
              <span>Tạo Mới Kỳ Báo Cáo</span>
            </Button>
          </div>
        }
      />

      <section
        aria-label="Tổng quan kỳ báo cáo"
        className="grid divide-y rounded-xl bg-card p-6 shadow-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0"
      >
        <SummaryMetric
          label="Kỳ báo cáo đang mở"
          value={stats?.open}
          unit="kỳ"
        />
        <SummaryMetric
          label="Kỳ báo cáo đã hoàn thành năm nay"
          value={stats?.closedThisYear}
          unit="kỳ"
        />
      </section>

      <section className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="flex flex-col gap-4 p-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex shrink-0 items-center gap-2">
            <h2 className="text-lg font-semibold">Danh sách kỳ báo cáo</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {data?.pagination.total ?? 0} tổng số
            </span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center xl:justify-end">
            <div
              role="radiogroup"
              aria-label="Lọc theo trạng thái"
              className="inline-flex w-fit shrink-0 rounded-lg bg-muted p-1"
            >
              {REPORTING_PERIOD_STATUS_FILTERS.map((option) => {
                const selected = status === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setStatus(option.value);
                      resetPage();
                    }}
                    className={cn(
                      'whitespace-nowrap rounded px-3.5 py-1.5 text-xs transition-colors',
                      selected
                        ? 'bg-card font-semibold text-primary shadow-xs'
                        : 'font-medium text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Tìm kiếm kỳ báo cáo..."
              aria-label="Tìm kiếm kỳ báo cáo"
              className="sm:w-64 xl:w-72"
              endIcon={<Search />}
            />
          </div>
        </div>

        <DataTable<ReportPeriod>
          data={data?.items ?? []}
          columns={columns}
          getRowId={(period) => period.id}
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          onRetry={() => void refetch()}
          emptyTitle="Không tìm thấy kỳ báo cáo"
          emptyDescription="Thử thay đổi bộ lọc hoặc tạo kỳ báo cáo mới."
          emptyIcon={ClipboardList}
          className="rounded-none border-x-0 border-b-0 shadow-none"
        />

        <DataTablePagination
          pagination={data?.pagination}
          page={page}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={setLimit}
          className="border-t px-6 py-4"
        />
      </section>

      <GenerateAnnualReportingPeriodsDialog
        open={dialog?.type === 'annual'}
        onOpenChangeAction={closeDialog}
      />
      <CreateReportingPeriodDialog
        open={dialog?.type === 'create'}
        onOpenChangeAction={closeDialog}
      />
      {dialog?.type === 'edit' ? (
        <EditReportingPeriodDialog
          key={dialog.period.id}
          period={dialog.period}
          open
          onOpenChangeAction={closeDialog}
        />
      ) : null}
      {dialog?.type === 'archive' ? (
        <ArchiveReportingPeriodDialog
          key={dialog.period.id}
          period={dialog.period}
          open
          onOpenChangeAction={closeDialog}
        />
      ) : null}
      {dialog?.type === 'delete' ? (
        <DeleteReportingPeriodDialog
          key={dialog.period.id}
          period={dialog.period}
          open
          onOpenChangeAction={closeDialog}
          onArchiveInsteadAction={(period) =>
            setDialog({ type: 'archive', period })
          }
        />
      ) : null}
    </div>
  );
}
