'use client';

import { AlertTriangle, RotateCcw, UserRound } from 'lucide-react';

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

import { USER_ROLE_LABELS } from '../constants';
import type { ManagedUser } from '../types';

type EnableUserDialogProps = {
  user: ManagedUser | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onConfirmAction: (user: ManagedUser) => void;
  isPending?: boolean;
};

export function EnableUserDialog({
  user,
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
}: EnableUserDialogProps) {
  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-lg">
        <DialogHeader className="gap-2 text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <RotateCcw className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold leading-tight">
                Kích hoạt lại tài khoản
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                Khôi phục quyền truy cập của tài khoản này vào Ecopark Hub.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserRound className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold leading-snug">
                {user.fullName}
              </p>
              <p className="break-all text-xs text-muted-foreground">
                {user.email} · {USER_ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-4.5 shrink-0" />
          <p className="leading-relaxed">
            Nếu tài khoản chưa từng kích hoạt, hệ thống sẽ gửi một liên kết kích
            hoạt mới. Phiên đăng nhập cũ không được khôi phục.
          </p>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending}>
              Hủy bỏ
            </Button>
          </DialogClose>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => onConfirmAction(user)}
            className="gap-2"
          >
            {isPending ? (
              <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : null}
            {isPending ? 'Đang xử lý...' : 'Xác nhận kích hoạt lại'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
