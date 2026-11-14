'use client';

import { type FormEvent, useMemo, useState } from 'react';

import { BadgeCheck, CalendarDays, Layers, Zap } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import { RECURRING_CYCLE_CONFIG, RECURRING_CYCLE_TYPES } from '../constants';
import type { NewReportingPeriod, RecurringCycleType } from '../types';
import { buildAnnualReportingPeriods } from '../utils';

type CycleSelection = 'all' | RecurringCycleType;

type GenerateAnnualReportingPeriodsDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onSubmitAction: (periods: NewReportingPeriod[]) => void;
  /** Names of periods that already exist, used to skip duplicates. */
  existingPeriodNames: readonly string[];
  isPending?: boolean;
  /** Overridable for tests; defaults to the current calendar year. */
  currentYear?: number;
};

const TOTAL_PERIODS_PER_YEAR = RECURRING_CYCLE_TYPES.reduce(
  (total, cycleType) =>
    total + RECURRING_CYCLE_CONFIG[cycleType].periodsPerYear,
  0,
);

function yearLabel(year: number, currentYear: number) {
  if (year === currentYear) return `${year} (Năm hiện tại - Chu kỳ chính)`;
  if (year === currentYear + 1) return `${year} (Năm tiếp theo)`;
  return String(year);
}

function cycleSelectionLabel(selection: CycleSelection) {
  if (selection === 'all') {
    return `★ Tất cả các loại chu kỳ (Mặc định khuyến nghị - ${TOTAL_PERIODS_PER_YEAR} kỳ)`;
  }
  const config = RECURRING_CYCLE_CONFIG[selection];
  return `${config.shortLabel} - ${config.periodsPerYear} kỳ`;
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="font-medium text-destructive">
      *
    </span>
  );
}

export function GenerateAnnualReportingPeriodsDialog({
  open,
  onOpenChangeAction,
  onSubmitAction,
  existingPeriodNames,
  isPending = false,
  currentYear = new Date().getFullYear(),
}: GenerateAnnualReportingPeriodsDialogProps) {
  const [year, setYear] = useState(currentYear);
  const [cycleSelection, setCycleSelection] = useState<CycleSelection>('all');
  const [skipExisting, setSkipExisting] = useState(true);

  const yearOptions = [currentYear, currentYear + 1, currentYear + 2];
  const selectedCycleTypes = useMemo(
    () => (cycleSelection === 'all' ? RECURRING_CYCLE_TYPES : [cycleSelection]),
    [cycleSelection],
  );

  const periodsToCreate = useMemo(() => {
    const generated = buildAnnualReportingPeriods(year, selectedCycleTypes);
    if (!skipExisting) return generated;
    const existing = new Set(existingPeriodNames);
    return generated.filter((period) => !existing.has(period.name));
  }, [year, selectedCycleTypes, skipExisting, existingPeriodNames]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setYear(currentYear);
      setCycleSelection('all');
      setSkipExisting(true);
    }
    onOpenChangeAction(isOpen);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (periodsToCreate.length === 0) return;
    onSubmitAction(periodsToCreate);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <div
          aria-hidden="true"
          className="h-1 bg-linear-to-r from-emerald-300 via-primary to-teal-700"
        />
        <DialogHeader className="gap-1 px-6 pt-6 pb-2 sm:text-left">
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Tự Động Tạo Kỳ Báo Cáo
            </DialogTitle>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Tạo hàng loạt
            </span>
          </div>
          <DialogDescription className="text-xs leading-relaxed">
            Hệ thống sẽ tự động khởi tạo và phân bổ thời hạn tiếp nhận cho các
            kỳ báo cáo định kỳ trong năm được chọn.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 px-6 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="annual-year" className="gap-1 font-semibold">
                Năm áp dụng <RequiredMark />
              </Label>
              <div className="relative">
                <CalendarDays
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Select
                  value={String(year)}
                  disabled={isPending}
                  onValueChange={(value) => setYear(Number(value))}
                >
                  <SelectTrigger
                    id="annual-year"
                    className="h-11 w-full border-transparent bg-muted pl-10"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((option) => (
                      <SelectItem key={option} value={String(option)}>
                        {yearLabel(option, currentYear)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="annual-cycle" className="gap-1 font-semibold">
                Loại chu kỳ áp dụng <RequiredMark />
              </Label>
              <div className="relative">
                <Layers
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Select
                  value={cycleSelection}
                  disabled={isPending}
                  onValueChange={(value) =>
                    setCycleSelection(value as CycleSelection)
                  }
                >
                  <SelectTrigger
                    id="annual-cycle"
                    className="h-11 w-full border-transparent bg-muted pl-10 font-medium"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {cycleSelectionLabel('all')}
                    </SelectItem>
                    {RECURRING_CYCLE_TYPES.map((cycleType) => (
                      <SelectItem key={cycleType} value={cycleType}>
                        {cycleSelectionLabel(cycleType)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <section
              aria-label="Xem trước kỳ báo cáo sẽ tạo"
              className="space-y-3 rounded-lg bg-primary/5 p-4 ring-1 ring-primary/10"
            >
              <div className="flex items-center justify-between gap-2">
                <p
                  aria-live="polite"
                  className="flex items-center gap-1.5 text-sm font-semibold"
                >
                  <BadgeCheck
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span>
                    Dự kiến khởi tạo:{' '}
                    <span className="font-bold text-primary">
                      {periodsToCreate.length} kỳ báo cáo
                    </span>{' '}
                    cho năm{' '}
                    <span className="font-bold text-primary">{year}</span>
                  </span>
                </p>
                <span className="shrink-0 rounded-full bg-emerald-200 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100">
                  Tự động hóa
                </span>
              </div>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {RECURRING_CYCLE_TYPES.map((cycleType) => {
                  const config = RECURRING_CYCLE_CONFIG[cycleType];
                  const selected = selectedCycleTypes.includes(cycleType);
                  return (
                    <li
                      key={cycleType}
                      className={cn(
                        'rounded bg-card p-2 shadow-xs transition-opacity',
                        !selected && 'opacity-50',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground">
                          {config.shortLabel}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-1.5 rounded-full',
                            selected ? 'bg-primary' : 'bg-border',
                          )}
                        />
                      </div>
                      <p className="pt-1 text-xs font-semibold">
                        {config.breakdownLabel}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs">
              <input
                type="checkbox"
                checked={skipExisting}
                onChange={(event) => setSkipExisting(event.target.checked)}
                disabled={isPending}
                className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-sm accent-primary"
              />
              <span>
                Bỏ qua nếu kỳ báo cáo đã tồn tại trong năm (Tránh sinh trùng lặp
                mã kỳ)
              </span>
            </label>
          </div>

          <DialogFooter className="gap-2 bg-muted/60 px-6 py-4">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="h-10 bg-card font-semibold"
                disabled={isPending}
              >
                Hủy
              </Button>
            </DialogClose>
            <Button
              type="submit"
              className="h-10 gap-1.5 px-5 font-semibold"
              disabled={isPending || periodsToCreate.length === 0}
            >
              <Zap className="size-4" />
              Tự động tạo kỳ báo cáo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
