'use client';

import { useMemo, useState } from 'react';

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
  MOCK_REPORTING_PERIODS,
  MOCK_REPORTING_PERIOD_SUMMARY,
  REPORTING_CYCLE_CONFIG,
  REPORTING_PERIOD_STATUS_FILTERS,
} from '../constants';
import type {
  NewReportingPeriod,
  ReportingPeriod,
  ReportingPeriodStatusFilter,
} from '../types';
import { formatDate, getReportingPeriodStatus } from '../utils';
import { CreateReportingPeriodDialog } from './CreateReportingPeriodDialog';
import { GenerateAnnualReportingPeriodsDialog } from './GenerateAnnualReportingPeriodsDialog';

type ActiveDialog = 'annual' | 'create' | null;

function SummaryMetric({
  label,
  value,
  unit,
  highlight = false,
}: {
  label: string;
  value: number;
  unit: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-2 text-center">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="flex items-baseline gap-1.5">
        <span
          className={cn(
            'text-4xl font-bold tracking-tight',
            highlight ? 'text-primary' : 'text-foreground',
          )}
        >
          {String(value).padStart(2, '0')}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </p>
    </div>
  );
}

export function ReportingPeriodManagement() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ReportingPeriodStatusFilter>('all');
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  // Local state until the reporting-period API is available.
  const [periods, setPeriods] = useState<ReportingPeriod[]>(() => [
    ...MOCK_REPORTING_PERIODS,
  ]);
  const { page, limit, setPage, setLimit, resetPage } = useDataTablePagination({
    defaultLimit: 10,
  });

  const summary = MOCK_REPORTING_PERIOD_SUMMARY;

  const filteredPeriods = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    return periods.filter(
      (period) =>
        (status === 'all' || period.status === status) &&
        (!keyword || period.name.toLocaleLowerCase('vi').includes(keyword)),
    );
  }, [periods, search, status]);

  const existingPeriodNames = useMemo(
    () => periods.map((period) => period.name),
    [periods],
  );

  const addPeriods = (newPeriods: readonly NewReportingPeriod[]) => {
    setPeriods((current) => {
      const nextId = Math.max(0, ...current.map((period) => period.id)) + 1;
      const created = newPeriods.map((period, index) => ({
        ...period,
        id: nextId + index,
        status: getReportingPeriodStatus(period.startDate, period.endDate),
      }));
      return [...created, ...current];
    });
    resetPage();
    setActiveDialog(null);
  };

  const pagedPeriods = useMemo(
    () => filteredPeriods.slice((page - 1) * limit, page * limit),
    [filteredPeriods, page, limit],
  );

  const columns = useMemo<DataTableColumn<ReportingPeriod>[]>(
    () => [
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
          <span className="text-xs font-medium text-foreground">
            {formatDate(period.startDate)}
          </span>
        ),
        width: 'min-w-[130px]',
      },
      {
        id: 'endDate',
        header: 'Ngày kết thúc',
        cell: (period) => (
          <span className="text-xs font-medium text-foreground">
            {formatDate(period.endDate)}
          </span>
        ),
        width: 'min-w-[130px]',
      },
      {
        id: 'actions',
        header: 'Thao tác',
        align: 'right',
        cell: (period) => (
          <div className="flex items-center justify-end gap-2">
            <Button
              size="xs"
              variant="ghost"
              className="font-semibold text-primary hover:text-primary"
              aria-label={`Chỉnh sửa ${period.name}`}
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
                <DropdownMenuItem disabled>Xem chi tiết</DropdownMenuItem>
                <DropdownMenuItem disabled>Xóa kỳ báo cáo</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
        width: 'min-w-[150px]',
      },
    ],
    [],
  );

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
              onClick={() => setActiveDialog('annual')}
            >
              <CalendarRange className="size-4" />
              <span>Tạo Kỳ Báo Cáo Theo Năm</span>
            </Button>
            <Button className="gap-2" onClick={() => setActiveDialog('create')}>
              <Plus className="size-4" />
              <span>Tạo Mới Kỳ Báo Cáo</span>
            </Button>
          </div>
        }
      />

      <section
        aria-label="Tổng quan kỳ báo cáo"
        className="grid divide-y rounded-xl bg-card p-6 shadow-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <SummaryMetric
          label="Kỳ báo cáo đang mở / đang tiếp nhận"
          value={summary.openCount}
          unit="kỳ"
        />
        <SummaryMetric
          label="Thời gian tiếp nhận trung bình"
          value={summary.averageIntakeDays}
          unit="ngày"
          highlight
        />
        <SummaryMetric
          label="Kỳ báo cáo đã hoàn thành năm nay"
          value={summary.completedThisYear}
          unit="kỳ"
        />
      </section>

      <section className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="flex flex-col gap-4 p-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex shrink-0 items-center gap-2">
            <h2 className="text-lg font-semibold">Danh sách kỳ báo cáo</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {filteredPeriods.length} tổng số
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

        <DataTable<ReportingPeriod>
          data={pagedPeriods}
          columns={columns}
          getRowId={(period) => period.id}
          emptyTitle="Không tìm thấy kỳ báo cáo"
          emptyDescription="Thử thay đổi bộ lọc hoặc tạo kỳ báo cáo mới."
          emptyIcon={ClipboardList}
          className="rounded-none border-x-0 border-b-0 shadow-none"
        />

        <DataTablePagination
          page={page}
          limit={limit}
          total={filteredPeriods.length}
          onPageChange={setPage}
          onLimitChange={setLimit}
          className="border-t px-6 py-4"
        />
      </section>

      <GenerateAnnualReportingPeriodsDialog
        open={activeDialog === 'annual'}
        onOpenChangeAction={(open) => {
          if (!open) setActiveDialog(null);
        }}
        existingPeriodNames={existingPeriodNames}
        onSubmitAction={(newPeriods) => {
          addPeriods(newPeriods);
          toast.success(`Đã tạo ${newPeriods.length} kỳ báo cáo.`);
        }}
      />
      <CreateReportingPeriodDialog
        open={activeDialog === 'create'}
        onOpenChangeAction={(open) => {
          if (!open) setActiveDialog(null);
        }}
        onSubmitAction={(input) => {
          addPeriods([input]);
          toast.success(`Đã tạo kỳ báo cáo "${input.name}".`);
        }}
      />
    </div>
  );
}
