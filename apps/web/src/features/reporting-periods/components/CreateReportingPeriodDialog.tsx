'use client';

import { type FormEvent, useState } from 'react';

import { CalendarCheck, CalendarDays, Info, PlusCircle } from 'lucide-react';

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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

import { REPORTING_CYCLE_CONFIG, REPORTING_CYCLE_OPTIONS } from '../constants';
import {
  type CreateReportingPeriodInput,
  createReportingPeriodInputSchema,
} from '../schemas';
import type { ReportingCycleType } from '../types';

type CreateReportingPeriodDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onSubmitAction: (input: CreateReportingPeriodInput) => void;
  isPending?: boolean;
};

type FormState = {
  name: string;
  cycleType: ReportingCycleType;
  startDate: string;
  endDate: string;
};

type FieldName = keyof FormState;

const INITIAL_FORM: FormState = {
  name: '',
  cycleType: 'annual',
  startDate: '',
  endDate: '',
};

// Makes the native picker indicator cover the whole field so a click
// anywhere opens the browser date picker, leaving room for the badges.
const DATE_INPUT_CLASS =
  'relative h-[42px] pr-20 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0';

function RequiredMark() {
  return (
    <span aria-hidden="true" className="font-bold text-destructive">
      *
    </span>
  );
}

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string | undefined;
}) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs text-destructive">
      {message}
    </p>
  );
}

function DateBadge({ children }: { children: string }) {
  return (
    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground">
      {children}
    </span>
  );
}

export function CreateReportingPeriodDialog({
  open,
  onOpenChangeAction,
  onSubmitAction,
  isPending = false,
}: CreateReportingPeriodDialogProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setForm(INITIAL_FORM);
      setErrors({});
    }
    onOpenChangeAction(isOpen);
  };

  const updateField = <K extends FieldName>(field: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = createReportingPeriodInputSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Partial<Record<FieldName, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as FieldName | undefined;
        if (field && !nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    onSubmitAction(parsed.data);
    setForm(INITIAL_FORM);
    setErrors({});
  };

  const dateError = errors.startDate ?? errors.endDate;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <DialogHeader className="border-b px-6 pt-6 pb-4 sm:text-left">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Tạo Mới Kỳ Báo Cáo
          </DialogTitle>
          <DialogDescription className="sr-only">
            Nhập tên, loại chu kỳ và thời gian tiếp nhận của kỳ báo cáo.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit}>
          <div className="space-y-4 p-6">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="period-name" className="gap-1 font-semibold">
                  Tên kỳ báo cáo <RequiredMark />
                </Label>
                <Tooltip delayDuration={100}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="Gợi ý đặt tên kỳ báo cáo"
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Info className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left">
                    Ví dụ: Năm 2026 - Bổ sung tháng 05
                  </TooltipContent>
                </Tooltip>
              </div>
              <Input
                id="period-name"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="Năm 2026 - Bổ sung tháng 05"
                className="h-[42px]"
                disabled={isPending}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'period-name-error' : undefined}
                autoFocus
              />
              <FieldError id="period-name-error" message={errors.name} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="period-cycle" className="gap-1 font-semibold">
                Loại chu kỳ <RequiredMark />
              </Label>
              <Select
                value={form.cycleType}
                disabled={isPending}
                onValueChange={(value) =>
                  updateField('cycleType', value as ReportingCycleType)
                }
              >
                <SelectTrigger
                  id="period-cycle"
                  className="h-[42px] w-full font-medium"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORTING_CYCLE_OPTIONS.map((cycleType) => (
                    <SelectItem key={cycleType} value={cycleType}>
                      {REPORTING_CYCLE_CONFIG[cycleType].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 flex items-center gap-1 text-sm font-semibold">
                Thời gian tiếp nhận <RequiredMark />
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="date"
                  aria-label="Ngày bắt đầu"
                  value={form.startDate}
                  onChange={(event) =>
                    updateField('startDate', event.target.value)
                  }
                  className={DATE_INPUT_CLASS}
                  disabled={isPending}
                  aria-invalid={Boolean(errors.startDate)}
                  aria-describedby={dateError ? 'period-date-error' : undefined}
                  startIcon={<CalendarDays />}
                  endIcon={<DateBadge>Bắt đầu</DateBadge>}
                />
                <Input
                  type="date"
                  aria-label="Ngày kết thúc"
                  value={form.endDate}
                  min={form.startDate || undefined}
                  onChange={(event) =>
                    updateField('endDate', event.target.value)
                  }
                  className={DATE_INPUT_CLASS}
                  disabled={isPending}
                  aria-invalid={Boolean(errors.endDate)}
                  aria-describedby={dateError ? 'period-date-error' : undefined}
                  startIcon={<CalendarCheck />}
                  endIcon={<DateBadge>Kết thúc</DateBadge>}
                />
              </div>
              <FieldError id="period-date-error" message={dateError} />
            </fieldset>
          </div>

          <DialogFooter className="gap-2.5 bg-muted/60 px-6 py-4">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="bg-card font-semibold"
                disabled={isPending}
              >
                Hủy
              </Button>
            </DialogClose>
            <Button
              type="submit"
              className={cn('gap-1.5 px-5 font-semibold shadow-md')}
              disabled={isPending}
            >
              <PlusCircle className="size-4" />
              Tạo kỳ báo cáo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
