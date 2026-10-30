'use client';

import { Clock, Mail, Send, UserRound } from 'lucide-react';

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

import type { ManagedUser } from '../types';

type UserInvitationDialogProps = {
  user: ManagedUser | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onConfirmAction: (user: ManagedUser) => void;
  isPending?: boolean;
};

export function UserInvitationDialog({
  user,
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
}: UserInvitationDialogProps) {
  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-lg">
        <DialogHeader className="gap-2 sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mail className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold leading-tight">
                Gửi lại thư kích hoạt tài khoản
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                Kiểm tra thông tin người nhận trước khi phát hành liên kết mới.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
          <div className="flex items-start gap-3 border-b pb-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserRound className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold">{user.fullName}</p>
              <p className="break-all text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/[0.04] p-3 text-sm">
            <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Email nhận thư
              </p>
              <p className="mt-0.5 break-all font-medium">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200">
          <Clock className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold text-amber-900 dark:text-amber-300">
              Liên kết mới có hiệu lực trong {INVITATION_EXPIRY_HOURS} giờ
            </p>
            <p className="text-muted-foreground dark:text-amber-200/80">
              Liên kết kích hoạt cũ sẽ tự động bị hủy hiệu lực sau khi gửi lại.
            </p>
          </div>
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
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                Đang gửi email...
              </>
            ) : (
              <>
                <Send className="size-4" />
                Xác nhận gửi lại
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
