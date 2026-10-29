'use client';

import { AlertTriangle, ShieldAlert, UserRound } from 'lucide-react';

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

import { USER_ROLE_LABELS, USER_STATUS_CONFIG } from '../constants';
import type { ManagedUser } from '../types';

type DisableUserDialogProps = {
  user: ManagedUser | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onConfirmAction: (user: ManagedUser) => void;
  isPending?: boolean;
};

export function DisableUserDialog({
  user,
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
}: DisableUserDialogProps) {
  if (!user) return null;

  const roleLabel = USER_ROLE_LABELS[user.role] ?? user.role;
  const statusConfig = USER_STATUS_CONFIG[user.status];

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-lg">
        <DialogHeader className="gap-2 sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <ShieldAlert className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold leading-tight">
                Vô hiệu hóa tài khoản
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                Tạm dừng quyền truy cập vào cổng Ecopark Hub của cán bộ này.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <UserRound className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground leading-snug truncate">
                  {user.fullName}
                </p>
                <p className="break-all text-xs text-muted-foreground mt-0.5">
                  {user.email}
                  {user.phone ? ` · ${user.phone}` : ''}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                {roleLabel}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusConfig.bgClass} ${statusConfig.textClass} ${statusConfig.borderClass}`}
              >
                {statusConfig.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 size-4.5 shrink-0" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold">
              Tài khoản sẽ bị vô hiệu hóa ngay lập tức
            </p>
            <p className="text-destructive/90">
              Người dùng này sẽ bị hủy phiên đăng nhập hiện tại và không thể
              truy cập bất kỳ tính năng nào cho đến khi được quản trị viên kích
              hoạt lại.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2 sm:gap-0">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending}>
              Hủy bỏ
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => onConfirmAction(user)}
            className="gap-2"
          >
            {isPending ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                Đang xử lý...
              </>
            ) : (
              'Xác nhận vô hiệu hóa'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
