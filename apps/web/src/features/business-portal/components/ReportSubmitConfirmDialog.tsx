'use client';

import { CheckCircle2, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type ReportSubmitConfirmDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onConfirmAction: () => void;
  isPending?: boolean;
};

export function ReportSubmitConfirmDialog({
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
}: ReportSubmitConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Keep the dialog open while the report is being submitted.
        if (!isPending) onOpenChangeAction(next);
      }}
    >
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <DialogTitle>Báo cáo đã hoàn thành</DialogTitle>
              <DialogDescription className="mt-1">
                Dữ liệu bước 6 đã được lưu và báo cáo sẵn sàng để nộp. Bạn có
                muốn nộp báo cáo ngay bây giờ không?
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            disabled={isPending}
            onClick={() => onOpenChangeAction(false)}
            type="button"
            variant="outline"
          >
            Để sau
          </Button>
          <Button
            className="gap-2"
            disabled={isPending}
            onClick={onConfirmAction}
            type="button"
          >
            {isPending ? (
              <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : (
              <Send className="size-4" />
            )}
            {isPending ? 'Đang nộp...' : 'Nộp báo cáo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
