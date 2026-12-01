'use client';

import { type FormEvent, useState } from 'react';

import { BadgeCheck, CalendarDays, Layers, Zap } from 'lucide-react';
import { toast } from 'sonner';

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

import {
  RECURRING_CYCLE_CONFIG,
  RECURRING_CYCLE_DISPLAY_ORDER,
  RECURRING_CYCLE_TYPES,
} from '../constants';
import { useReportPeriodMutations } from '../hooks/useReportPeriods';
import type { RecurringReportCycleType } from '../types';
import { describePeriodError, vietnamYear } from '../utils';
import { FormError, RequiredMark } from './FormParts';

type CycleSelection = 'all' | RecurringReportCycleType;

type GenerateAnnualReportingPeriodsDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  /** Overridable for tests; defaults to the current calendar year. */
  currentYear?: number;
};

const TOTAL_PERIODS_PER_YEAR = RECURRING_CYCLE_TYPES.reduce(
  (total, cycleType) =>
    total + RECURRING_CYCLE_CONFIG[cycleType].periodsPerYear,
  0,
);

function cycleSelectionLabel(selection: CycleSelection) {
  if (selection === 'all') {
    return `★ Tất cả các loại chu kỳ (Mặc định khuyến nghị - ${TOTAL_PERIODS_PER_YEAR} kỳ)`;
  }
  const config = RECURRING_CYCLE_CONFIG[selection];
  return `${config.shortLabel} - ${config.periodsPerYear} kỳ`;
}

function yearLabel(year: number, currentYear: number) {
  if (year === currentYear) return `${year} (Năm hiện tại - Chu kỳ chính)`;
  if (year === currentYear + 1) return `${year} (Năm tiếp theo)`;
  return String(year);
}

export function GenerateAnnualReportingPeriodsDialog({
  open,
  onOpenChangeAction,
  currentYear = vietnamYear(),
}: GenerateAnnualReportingPeriodsDialogProps) {
  const { mutateAsync: generate } = useReportPeriodMutations().generate;
  const [year, setYear] = useState(currentYear);
  const [cycleSelection, setCycleSelection] = useState<CycleSelection>('all');
  const [skipExisting, setSkipExisting] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  const yearOptions = [currentYear, currentYear + 1, currentYear + 2];
  const cycleTypes =
    cycleSelection === 'all' ? RECURRING_CYCLE_TYPES : [cycleSelection];
  // Fixed count per cycle; the server reports skipped periods after submit.
  const createCount = cycleTypes.reduce(
    (total, cycleType) =>
      total + RECURRING_CYCLE_CONFIG[cycleType].periodsPerYear,
    0,
  );

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setYear(currentYear);
      setCycleSelection('all');
      setSkipExisting(true);
      setSubmitError(undefined);
    }
    onOpenChangeAction(isOpen);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (createCount === 0) return;
    setSubmitting(true);
    setSubmitError(undefined);
    try {
      const result = await generate({
        year,
        cycleTypes: [...cycleTypes],
        skipExisting,
        dryRun: false,
      });
      const skipped = result.planned.filter(
        (item) => item.outcome === 'skip_existing',
      ).length;
      toast.success(
        `Đã tạo ${result.created.length} kỳ, bỏ qua ${skipped} kỳ đã tồn tại`,
      );
      handleOpenChange(false);
    } catch (error) {
      setSubmitError(describePeriodError(error).message);
    } finally {
      setSubmitting(false);
    }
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
            Hệ thống tự động khởi tạo các kỳ báo cáo định kỳ trong năm được
            chọn. Hạn nộp mặc định là ngày kết thúc của từng kỳ.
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
                  disabled={submitting}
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
                  disabled={submitting}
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
                    {RECURRING_CYCLE_DISPLAY_ORDER.map((cycleType) => (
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
                      {createCount} kỳ báo cáo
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
                {RECURRING_CYCLE_DISPLAY_ORDER.map((cycleType) => {
                  const config = RECURRING_CYCLE_CONFIG[cycleType];
                  const selected = cycleTypes.includes(cycleType);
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
                disabled={submitting}
                className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-sm accent-primary"
              />
              <span>
                Bỏ qua nếu kỳ báo cáo đã tồn tại trong năm (Tránh sinh trùng lặp
                mã kỳ)
              </span>
            </label>
            <FormError message={submitError} />
          </div>

          <DialogFooter className="gap-2 bg-muted/60 px-6 py-4">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="h-10 bg-card font-semibold"
                disabled={submitting}
              >
                Hủy
              </Button>
            </DialogClose>
            <Button
              type="submit"
              className="h-10 gap-1.5 px-5 font-semibold"
              disabled={submitting || createCount === 0}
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
