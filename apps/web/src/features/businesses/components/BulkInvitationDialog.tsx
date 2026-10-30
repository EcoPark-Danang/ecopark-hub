'use client';

import { AlertTriangle, Clock, Mail, Send } from 'lucide-react';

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
import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import type { Business } from '../types';

type BulkInvitationDialogProps = {
  selectedBusinesses: Business[];
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onConfirmAction: (businessIds: number[]) => void;
  isPending?: boolean;
};

export function BulkInvitationDialog({
  selectedBusinesses,
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
}: BulkInvitationDialogProps) {
  const validBusinesses = selectedBusinesses.filter((b) => Boolean(b.email));
  const missingEmailCount = selectedBusinesses.length - validBusinesses.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary sm:mx-0">
            <Mail className="size-6" />
          </div>
          <DialogTitle className="text-xl">
            Gửi email kích hoạt hàng loạt
          </DialogTitle>
          <DialogDescription>
            Hệ thống sẽ gửi email tự động kèm liên kết kích hoạt (
            {INVITATION_EXPIRY_HOURS} giờ) tới từng doanh nghiệp được chọn.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border bg-muted/30 p-4 text-sm">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-muted-foreground">
              Tổng số doanh nghiệp đã chọn:
            </span>
            <span className="font-semibold text-foreground">
              {selectedBusinesses.length}
            </span>
          </div>

          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-muted-foreground">
              Đủ điều kiện gửi (có email):
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {validBusinesses.length} doanh nghiệp
            </span>
          </div>

          {missingEmailCount > 0 ? (
            <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
              <AlertTriangle className="size-4 shrink-0" />
              <span>
                Có {missingEmailCount} doanh nghiệp chưa có email sẽ tự động bị
                bỏ qua.
              </span>
            </div>
          ) : null}

          <div className="max-h-40 overflow-y-auto space-y-1 rounded border bg-background p-2">
            {validBusinesses.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between text-xs py-1 px-1.5 hover:bg-muted/50 rounded"
              >
                <span className="font-medium truncate max-w-[240px]">
                  {b.name}
                </span>
                <span className="font-mono text-muted-foreground truncate max-w-[180px]">
                  {b.email}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
          <Clock className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <p>
            Mỗi liên kết kích hoạt có hiệu lực trong {INVITATION_EXPIRY_HOURS}{' '}
            giờ. Doanh nghiệp mở liên kết để tạo mật khẩu đăng nhập cổng portal.
          </p>
        </div>

        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending}>
              Hủy
            </Button>
          </DialogClose>
          <Button
            type="button"
            disabled={validBusinesses.length === 0 || isPending}
            onClick={() => onConfirmAction(validBusinesses.map((b) => b.id))}
            className="gap-2"
          >
            {isPending ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                Đang gửi...
              </>
            ) : (
              <>
                <Send className="size-4" />
                Gửi cho {validBusinesses.length} doanh nghiệp
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
