'use client';

import { type FormEvent, useState } from 'react';

import { Archive } from 'lucide-react';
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

import { useReportPeriodMutations } from '../hooks/useReportPeriods';
import { ARCHIVE_REASON_MAX_LENGTH } from '../schemas';
import type { ReportPeriod } from '../types';
import { describePeriodError } from '../utils';
import { FormError } from './FormParts';

type ArchiveReportingPeriodDialogProps = {
  period: ReportPeriod;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
};

export function ArchiveReportingPeriodDialog({
  period,
  open,
  onOpenChangeAction,
}: ArchiveReportingPeriodDialogProps) {
  const { archive } = useReportPeriodMutations();
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reason.trim();

    try {
      await archive.mutateAsync({
        id: period.id,
        ...(trimmed ? { reason: trimmed } : {}),
      });
      toast.success(`Đã lưu trữ kỳ báo cáo "${period.name}".`);
      onOpenChangeAction(false);
    } catch (error) {
      setFormError(describePeriodError(error).message);
    }
  };

  const isPending = archive.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle>Lưu trữ kỳ báo cáo?</DialogTitle>
          <DialogDescription>
            Kỳ <strong>{period.name}</strong> sẽ bị ẩn khỏi thiết lập báo cáo và
            các báo cáo nháp, bị từ chối sẽ không thể chỉnh sửa. Bạn có thể bỏ
            lưu trữ sau.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="archive-reason" className="font-semibold">
              Lý do (không bắt buộc)
            </Label>
            <textarea
              id="archive-reason"
              value={reason}
              maxLength={ARCHIVE_REASON_MAX_LENGTH}
              rows={3}
              disabled={isPending}
              onChange={(event) => setReason(event.target.value)}
              className="w-full rounded-md border border-input bg-transparent px-3.5 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
            />
            <p className="text-right text-xs text-muted-foreground">
              {reason.length}/{ARCHIVE_REASON_MAX_LENGTH}
            </p>
          </div>
          <FormError message={formError} />
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Hủy bỏ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isPending} className="gap-2">
              <Archive className="size-4" />
              {isPending ? 'Đang lưu trữ...' : 'Lưu trữ kỳ'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
