'use client';

import { type ChangeEvent, useState } from 'react';

import {
  Clock,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  UserPlus,
  UserRound,
} from 'lucide-react';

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
import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import { MANAGED_USER_ROLE_OPTIONS, ROLE_DESCRIPTIONS } from '../constants';
import { type CreateUserInput, createUserInputSchema } from '../schemas';
import type { UserRole } from '../types';

type CreateUserDialogProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onSubmitAction: (data: CreateUserInput) => void;
  isPending?: boolean;
};

const INITIAL_FORM: {
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
} = {
  fullName: '',
  email: '',
  phone: '',
  role: 'officer',
};

export function CreateUserDialog({
  open,
  onOpenChangeAction,
  onSubmitAction,
  isPending = false,
}: CreateUserDialogProps) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setForm(INITIAL_FORM);
      setFieldErrors({});
    }
    onOpenChangeAction(isOpen);
  };

  const handleFieldChange = (
    field: keyof typeof INITIAL_FORM,
    value: string,
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (event: ChangeEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});

    const parsed = createUserInputSchema.safeParse({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      role: form.role,
      phone: form.phone.trim() ? form.phone.trim() : undefined,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path[0];
        if (typeof path === 'string' && !errors[path]) {
          errors[path] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    onSubmitAction(parsed.data);
  };

  const activeRoleDescription =
    ROLE_DESCRIPTIONS[form.role] ??
    'Cán bộ được phân quyền truy cập hệ thống theo vai trò được chọn.';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="p-6 sm:max-w-xl gap-5">
        <DialogHeader className="gap-2 sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserPlus className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold leading-tight">
                Mời cán bộ mới
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Khởi tạo tài khoản cán bộ và phát hành liên kết kích hoạt bảo
                mật qua email.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label
                htmlFor="user-fullname"
                className="text-xs font-semibold text-foreground flex items-center justify-between"
              >
                <span>
                  Họ và tên cán bộ <span className="text-destructive">*</span>
                </span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  Tên hiển thị trên hệ thống
                </span>
              </Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="user-fullname"
                  value={form.fullName}
                  onChange={(e) =>
                    handleFieldChange('fullName', e.target.value)
                  }
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className={`pl-9 h-9.5 text-sm ${fieldErrors.fullName ? 'border-destructive' : ''}`}
                  disabled={isPending}
                  autoFocus
                />
              </div>
              {fieldErrors.fullName ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.fullName}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="user-email"
                className="text-xs font-semibold text-foreground flex items-center justify-between"
              >
                <span>
                  Email nhận thư kích hoạt{' '}
                  <span className="text-destructive">*</span>
                </span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  Email công vụ / liên hệ
                </span>
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="user-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="canbo.ecopark@danang.gov.vn"
                  className={`pl-9 h-9.5 text-sm ${fieldErrors.email ? 'border-destructive' : ''}`}
                  disabled={isPending}
                />
              </div>
              {fieldErrors.email ? (
                <p className="text-xs text-destructive">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="user-phone"
                  className="text-xs font-semibold text-foreground"
                >
                  Số điện thoại{' '}
                  <span className="text-muted-foreground font-normal">
                    (Tùy chọn)
                  </span>
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="user-phone"
                    value={form.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    placeholder="0905 123 456"
                    className={`pl-9 h-9.5 text-sm ${fieldErrors.phone ? 'border-destructive' : ''}`}
                    disabled={isPending}
                  />
                </div>
                {fieldErrors.phone ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.phone}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="user-role"
                  className="text-xs font-semibold text-foreground"
                >
                  Vai trò trong hệ thống{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <select
                    id="user-role"
                    value={form.role}
                    onChange={(e) =>
                      handleFieldChange('role', e.target.value as UserRole)
                    }
                    className="h-9.5 w-full rounded-md border border-input bg-background pl-9 pr-8 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring cursor-pointer"
                    disabled={isPending}
                  >
                    {MANAGED_USER_ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-2.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0 text-primary mt-0.5" />
              <div className="leading-snug">
                <span className="font-semibold text-foreground">
                  Quyền hạn:{' '}
                </span>
                <span>{activeRoleDescription}</span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200">
            <Clock className="size-4.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-semibold text-amber-900 dark:text-amber-300">
                {`Thời hạn hiệu lực của liên kết: ${INVITATION_EXPIRY_HOURS} giờ`}
              </p>
              <p className="text-muted-foreground dark:text-amber-200/80">
                Người dùng sẽ mở email, nhấp vào liên kết bảo mật để thiết lập
                mật khẩu đăng nhập cổng Ecopark Hub. Tài khoản ở trạng thái
                &ldquo;Chờ kích hoạt&rdquo; cho đến khi hoàn tất.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Hủy bỏ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isPending} className="gap-2">
              {isPending ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                  Đang phát hành thư...
                </>
              ) : (
                <>
                  <UserPlus className="size-4" />
                  Gửi lời mời kích hoạt
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
