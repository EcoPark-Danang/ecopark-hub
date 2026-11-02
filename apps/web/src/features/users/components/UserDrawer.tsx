'use client';

import {
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldOff,
  UserRound,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

import { USER_ROLE_LABELS, USER_STATUS_CONFIG } from '../constants';
import type { ManagedUser } from '../types';

type UserDrawerProps = {
  user: ManagedUser | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onEditClickAction: (user: ManagedUser) => void;
  onResendInvitationClickAction: (user: ManagedUser) => void;
  onDisableClickAction: (user: ManagedUser) => void;
  onEnableClickAction: (user: ManagedUser) => void;
};

function displayDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString('vi-VN') : 'Chưa cập nhật';
}

export function UserDrawer({
  user,
  open,
  onOpenChangeAction,
  onEditClickAction,
  onResendInvitationClickAction,
  onDisableClickAction,
  onEnableClickAction,
}: UserDrawerProps) {
  if (!user) return null;

  const statusConfig = USER_STATUS_CONFIG[user.status];
  const statusLabel =
    user.status === 'invited' && user.invitationExpired
      ? 'Lời mời hết hạn'
      : statusConfig.label;
  const canDisable = user.status !== 'disabled' && user.role !== 'admin';

  return (
    <Sheet open={open} onOpenChange={onOpenChangeAction}>
      <SheetContent className="flex h-full w-full flex-col bg-background p-0 sm:max-w-lg">
        <SheetHeader className="space-y-2.5 border-b p-6 pb-4 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusConfig.bgClass} ${statusConfig.textClass} ${statusConfig.borderClass}`}
            >
              {statusLabel}
            </span>
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
              {USER_ROLE_LABELS[user.role]}
            </span>
          </div>
          <div>
            <SheetTitle className="break-words text-xl font-bold leading-snug">
              {user.fullName}
            </SheetTitle>
            <SheetDescription className="mt-1 flex items-center gap-1.5 text-xs">
              <Mail className="size-3.5" />
              <span className="break-all">{user.email}</span>
            </SheetDescription>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              className="gap-1.5 shadow-sm"
              onClick={() => onEditClickAction(user)}
            >
              <Pencil className="size-3.5" />
              Chỉnh sửa
            </Button>
            {user.status === 'invited' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50 dark:hover:text-amber-200"
                onClick={() => onResendInvitationClickAction(user)}
              >
                Gửi lại lời mời
              </Button>
            ) : null}
            {canDisable ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5 border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50 dark:hover:text-red-200"
                onClick={() => onDisableClickAction(user)}
              >
                <ShieldOff className="size-3.5" />
                Vô hiệu hóa
              </Button>
            ) : null}
            {user.status === 'disabled' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-200"
                onClick={() => onEnableClickAction(user)}
              >
                Kích hoạt lại
              </Button>
            ) : null}
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Thông tin tài khoản
            </h3>
            <div className="divide-y rounded-xl border bg-card">
              <div className="flex items-start gap-3 p-3.5">
                <UserRound className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Họ và tên
                  </p>
                  <p className="mt-0.5 text-sm font-semibold">
                    {user.fullName}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Email đăng nhập
                  </p>
                  <p className="mt-0.5 break-all text-sm font-semibold">
                    {user.email}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Số điện thoại
                  </p>
                  <p className="mt-0.5 text-sm font-medium">
                    {user.phone ?? (
                      <span className="italic text-muted-foreground">
                        Chưa cập nhật
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Phân quyền và phạm vi
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border bg-card p-3.5">
                <p className="text-[11px] text-muted-foreground">Vai trò</p>
                <p className="mt-1 text-sm font-semibold">
                  {USER_ROLE_LABELS[user.role]}
                </p>
              </div>
              <div className="rounded-xl border bg-card p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <MapPin className="size-3.5" /> KCN phụ trách
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {user.zoneIds.length
                    ? user.zoneIds.join(', ')
                    : 'Toàn hệ thống'}
                </p>
              </div>
            </div>
          </section>

          <Separator />

          <section className="space-y-2.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between gap-3 py-1">
              <span className="flex items-center gap-1.5">
                <Calendar className="size-3.5" /> Ngày tạo tài khoản
              </span>
              <span className="font-mono font-medium text-foreground">
                {displayDate(user.createdAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1">
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5" /> Đăng nhập gần nhất
              </span>
              <span className="font-mono font-medium text-foreground">
                {displayDate(user.lastLoginAt)}
              </span>
            </div>
            {user.onboardedAt ? (
              <div className="flex items-center justify-between gap-3 py-1">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-500" /> Kích
                  hoạt
                </span>
                <span className="font-mono font-medium text-foreground">
                  {displayDate(user.onboardedAt)}
                </span>
              </div>
            ) : null}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
