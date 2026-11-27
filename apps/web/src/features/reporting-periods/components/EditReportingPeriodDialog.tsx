'use client';

import { type FormEvent, useState } from 'react';

import { CalendarCheck, CalendarClock, CalendarDays, Save } from 'lucide-react';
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

import { useReportPeriodMutations } from '../hooks/useReportPeriods';
import { editReportingPeriodFormSchema } from '../schemas';
import type { ReportPeriod, UpdateReportPeriodRequest } from '../types';
import { describePeriodError, formErrorMessage, toVietnamDate } from '../utils';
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

type EditReportingPeriodDialogProps = {
  /** Mount with `key={period.id}` so the form starts from this period. */
  period: ReportPeriod;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
};

export function EditReportingPeriodDialog({
  period,
  open,
  onOpenChangeAction,
}: EditReportingPeriodDialogProps) {
  const { update } = useReportPeriodMutations();
  const initialDeadline = toVietnamDate(period.submissionDeadline);
  const [name, setName] = useState(period.name);
  const [startDate, setStartDate] = useState(period.startDate);
  const [endDate, setEndDate] = useState(period.endDate);
  const [deadline, setDeadline] = useState(initialDeadline);
  const [deadlineTouched, setDeadlineTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | undefined>();

  const canEditSchedule = period.permissions.canEditSchedule;
  // A deadline that equals the end date keeps following it, as the server does.
  const followsEndDate = initialDeadline === period.endDate;
  const effectiveDeadline = deadlineTouched
    ? deadline
    : followsEndDate
      ? endDate
      : initialDeadline;

  const clearError = (field: string) =>
    setErrors(({ [field]: _removed, ...rest }) => rest);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const parsed = editReportingPeriodFormSchema.safeParse({
      name,
      startDate,
      endDate,
      submissionDeadlineDate: effectiveDeadline,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] ??= issue.message;
      }
      setErrors(next);
      return;
    }

    const values = parsed.data;
    // What the server stores when no deadline is sent: a deadline that
    // followed the end date moves with it, otherwise the stored one is kept.
    const serverDerivedDeadline = followsEndDate
      ? values.endDate
      : initialDeadline;
    const input: UpdateReportPeriodRequest = {
      ...(values.name !== period.name ? { name: values.name } : {}),
      ...(values.startDate !== period.startDate
        ? { startDate: values.startDate }
        : {}),
      ...(values.endDate !== period.endDate ? { endDate: values.endDate } : {}),
      ...(values.submissionDeadlineDate !== serverDerivedDeadline
        ? { submissionDeadlineDate: values.submissionDeadlineDate }
        : {}),
    };
    if (Object.keys(input).length === 0) {
      setFormError('Chưa có thay đổi nào.');
      return;
    }

    try {
      await update.mutateAsync({ id: period.id, input });
      toast.success('Đã cập nhật kỳ báo cáo.');
      onOpenChangeAction(false);
    } catch (error) {
      const description = describePeriodError(error);
      setErrors(description.fieldErrors);
      setFormError(formErrorMessage(description, RENDERED_FIELDS));
    }
  };

  const isPending = update.isPending;
  const dateError = errors.startDate ?? errors.endDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <DialogHeader className="border-b px-6 pt-6 pb-4 sm:text-left">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Chỉnh Sửa Kỳ Báo Cáo
          </DialogTitle>
          <DialogDescription className="text-xs">
            {canEditSchedule
              ? 'Cập nhật tên, thời gian tiếp nhận và hạn nộp.'
              : 'Kỳ đã có báo cáo hoặc đã lưu trữ nên không thể đổi ngày bắt đầu và kết thúc.'}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit}>
          <div className="space-y-4 p-6">
            <div className="space-y-1.5">
              <Label htmlFor="edit-period-name" className="gap-1 font-semibold">
                Tên kỳ báo cáo <RequiredMark />
              </Label>
              <Input
                id="edit-period-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError('name');
                }}
                className="h-[42px]"
                disabled={isPending}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name ? 'edit-period-name-error' : undefined
                }
              />
              <FieldError id="edit-period-name-error" message={errors.name} />
            </div>

            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-semibold">
                Thời gian tiếp nhận
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="date"
                  aria-label="Ngày bắt đầu"
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    clearError('startDate');
                  }}
                  className={DATE_INPUT_CLASS}
                  disabled={isPending || !canEditSchedule}
                  aria-invalid={Boolean(errors.startDate)}
                  aria-describedby={
                    dateError ? 'edit-period-date-error' : undefined
                  }
                  startIcon={<CalendarDays />}
                  endIcon={<DateBadge>Bắt đầu</DateBadge>}
                />
                <Input
                  type="date"
                  aria-label="Ngày kết thúc"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    clearError('endDate');
                  }}
                  className={DATE_INPUT_CLASS}
                  disabled={isPending || !canEditSchedule}
                  aria-invalid={Boolean(errors.endDate)}
                  aria-describedby={
                    dateError ? 'edit-period-date-error' : undefined
                  }
                  startIcon={<CalendarCheck />}
                  endIcon={<DateBadge>Kết thúc</DateBadge>}
                />
              </div>
              <FieldError id="edit-period-date-error" message={dateError} />
            </fieldset>

            <div className="space-y-1.5">
              <p className="text-sm font-semibold">Hạn nộp</p>
              <Input
                type="date"
                aria-label="Hạn nộp"
                value={effectiveDeadline}
                min={endDate || undefined}
                onChange={(event) => {
                  setDeadline(event.target.value);
                  setDeadlineTouched(true);
                  clearError('submissionDeadlineDate');
                }}
                className={DATE_INPUT_CLASS}
                disabled={isPending}
                aria-invalid={Boolean(errors.submissionDeadlineDate)}
                aria-describedby={
                  errors.submissionDeadlineDate
                    ? 'edit-period-deadline-error'
                    : undefined
                }
                startIcon={<CalendarClock />}
                endIcon={<DateBadge>Hạn nộp</DateBadge>}
              />
              <FieldError
                id="edit-period-deadline-error"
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
              <Save className="size-4" />
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
