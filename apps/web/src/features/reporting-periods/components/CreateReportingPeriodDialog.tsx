'use client';

import { type FormEvent, useState } from 'react';

import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Info,
  PlusCircle,
} from 'lucide-react';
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

import { REPORTING_CYCLE_CONFIG, REPORTING_CYCLE_OPTIONS } from '../constants';
import { useReportPeriodMutations } from '../hooks/useReportPeriods';
import { createReportingPeriodInputSchema } from '../schemas';
import type { ReportCycleType } from '../types';
import { describePeriodError, formErrorMessage } from '../utils';
import {
  DATE_INPUT_CLASS,
  DateBadge,
  FieldError,
  FormError,
  RequiredMark,
} from './FormParts';

/** Fields that render their own error message in this form. */
const RENDERED_FIELDS = [
  'name',
  'startDate',
  'endDate',
  'submissionDeadlineDate',
] as const;

type CreateReportingPeriodDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
};

type FormState = {
  name: string;
  cycleType: ReportCycleType;
  startDate: string;
  endDate: string;
};

const INITIAL_FORM: FormState = {
  name: '',
  cycleType: 'annual',
  startDate: '',
  endDate: '',
};

type Errors = Record<string, string>;

export function CreateReportingPeriodDialog({
  open,
  onOpenChangeAction,
}: CreateReportingPeriodDialogProps) {
  const { create } = useReportPeriodMutations();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  // The deadline follows `endDate` until the user edits it.
  const [deadline, setDeadline] = useState('');
  const [deadlineTouched, setDeadlineTouched] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | undefined>();

  const effectiveDeadline = deadlineTouched ? deadline : form.endDate;

  const reset = () => {
    setForm(INITIAL_FORM);
    setDeadline('');
    setDeadlineTouched(false);
    setErrors({});
    setFormError(undefined);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) reset();
    onOpenChangeAction(isOpen);
  };

  const updateField = <K extends keyof FormState>(
    field: K,
    value: FormState[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = createReportingPeriodInputSchema.safeParse({
      ...form,
      ...(deadlineTouched ? { submissionDeadlineDate: deadline } : {}),
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        next[field] ??= issue.message;
      }
      setErrors(next);
      return;
    }

    try {
      await create.mutateAsync(parsed.data);
      toast.success(`Đã tạo kỳ báo cáo "${parsed.data.name}".`);
      reset();
      onOpenChangeAction(false);
    } catch (error) {
      const description = describePeriodError(error);
      setErrors(description.fieldErrors);
      setFormError(formErrorMessage(description, RENDERED_FIELDS));
    }
  };

  const isPending = create.isPending;
  const dateError = errors.startDate ?? errors.endDate;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <DialogHeader className="border-b px-6 pt-6 pb-4 sm:text-left">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Tạo Mới Kỳ Báo Cáo
          </DialogTitle>
          <DialogDescription className="sr-only">
            Nhập tên, loại chu kỳ, thời gian tiếp nhận và hạn nộp của kỳ báo
            cáo.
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
                  updateField('cycleType', value as ReportCycleType)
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
              {form.cycleType === 'supplementary' ? (
                <p className="text-xs text-muted-foreground">
                  Kỳ bổ sung áp dụng cho tất cả doanh nghiệp.
                </p>
              ) : null}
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

            <div className="space-y-1.5">
              <p className="text-sm font-semibold">Hạn nộp</p>
              <Input
                type="date"
                aria-label="Hạn nộp"
                value={effectiveDeadline}
                min={form.endDate || undefined}
                onChange={(event) => {
                  setDeadline(event.target.value);
                  setDeadlineTouched(true);
                  setErrors(
                    ({ submissionDeadlineDate: _removed, ...rest }) => rest,
                  );
                }}
                className={DATE_INPUT_CLASS}
                disabled={isPending}
                aria-invalid={Boolean(errors.submissionDeadlineDate)}
                aria-describedby={
                  errors.submissionDeadlineDate
                    ? 'period-deadline-error'
                    : undefined
                }
                startIcon={<CalendarClock />}
                endIcon={<DateBadge>Hạn nộp</DateBadge>}
              />
              <p className="text-xs text-muted-foreground">
                Mặc định là ngày kết thúc. Doanh nghiệp không thể nộp sau hạn
                này.
              </p>
              <FieldError
                id="period-deadline-error"
                message={errors.submissionDeadlineDate}
              />
            </div>

            <FormError message={formError} />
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
              className="gap-1.5 px-5 font-semibold shadow-md"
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
