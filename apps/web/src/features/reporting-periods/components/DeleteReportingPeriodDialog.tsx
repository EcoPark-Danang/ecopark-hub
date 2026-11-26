'use client';

import { useState } from 'react';

import { AlertTriangle, Archive, Trash2 } from 'lucide-react';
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
import { ApiError } from '@/lib/api/errors';

import { useReportPeriodMutations } from '../hooks/useReportPeriods';
import type { ReportPeriod } from '../types';
import { describePeriodError } from '../utils';
import { FormError } from './FormParts';

type DeleteReportingPeriodDialogProps = {
  period: ReportPeriod;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  /** Called when the period has reports and the admin picks "Lưu trữ". */
  onArchiveInsteadAction: (period: ReportPeriod) => void;
};

type InUse = { reportCount: number | null };

export function DeleteReportingPeriodDialog({
  period,
  open,
  onOpenChangeAction,
  onArchiveInsteadAction,
}: DeleteReportingPeriodDialogProps) {
  const { remove } = useReportPeriodMutations();
  const [inUse, setInUse] = useState<InUse | null>(null);
  const [formError, setFormError] = useState<string | undefined>();

  const handleConfirm = async () => {
    try {
      await remove.mutateAsync(period.id);
      toast.success(`Đã xóa kỳ báo cáo "${period.name}".`);
      onOpenChangeAction(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'PERIOD_IN_USE') {
        const count = error.details?.reportCount;
        setInUse({ reportCount: typeof count === 'number' ? count : null });
        return;
      }
      setFormError(describePeriodError(error).message);
    }
  };

  const isPending = remove.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle>Xóa kỳ báo cáo?</DialogTitle>
              <DialogDescription className="mt-1">
                Chỉ xóa được kỳ chưa có báo cáo nào.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {inUse ? (
          <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm leading-relaxed">
            Kỳ <strong>{period.name}</strong>{' '}
            {inUse.reportCount === null
              ? 'đã có báo cáo'
              : `đã có ${inUse.reportCount} báo cáo`}{' '}
            nên không thể xóa. Bạn có thể lưu trữ kỳ này thay thế.
          </p>
        ) : (
          <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm leading-relaxed">
            Kỳ <strong>{period.name}</strong> sẽ bị xóa vĩnh viễn và không thể
            khôi phục.
          </p>
        )}
        <FormError message={formError} />

        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending}>
              Hủy bỏ
            </Button>
          </DialogClose>
          {inUse ? (
            <Button
              type="button"
              className="gap-2"
              onClick={() => onArchiveInsteadAction(period)}
            >
              <Archive className="size-4" />
              Lưu trữ
            </Button>
          ) : (
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={() => void handleConfirm()}
              className="gap-2"
            >
              <Trash2 className="size-4" />
              {isPending ? 'Đang xóa...' : 'Xóa kỳ báo cáo'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
