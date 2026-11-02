'use client';

import { useState } from 'react';

import { Mail, Pencil, Phone, UserRound } from 'lucide-react';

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

import { MANAGED_USER_ROLE_OPTIONS, USER_ROLE_LABELS } from '../constants';
import { type UpdateUserInput, updateUserInputSchema } from '../schemas';
import type { ManagedUser, UserRole } from '../types';

type EditUserDialogProps = {
  user: ManagedUser | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onSubmitAction: (data: UpdateUserInput) => void;
  isPending?: boolean;
};

type FormState = {
  fullName: string;
  phone: string;
  role: UserRole;
};

function initialForm(user: ManagedUser): FormState {
  return { fullName: user.fullName, phone: user.phone ?? '', role: user.role };
}

export function EditUserDialog({
  user,
  open,
  onOpenChangeAction,
  onSubmitAction,
  isPending = false,
}: EditUserDialogProps) {
  const [form, setForm] = useState<FormState | null>(
    user ? initialForm(user) : null,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!user || !form) return null;

  const isAdmin = user.role === 'admin';
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = updateUserInputSchema.safeParse({
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      ...(isAdmin ? {} : { role: form.role }),
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path[0];
        if (typeof path === 'string' && !errors[path])
          errors[path] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    onSubmitAction(parsed.data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-xl">
        <DialogHeader className="gap-2 text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pencil className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                Chỉnh sửa người dùng
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                Cập nhật thông tin được phép của tài khoản nội bộ.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-user-fullname">Họ và tên</Label>
            <div className="relative">
              <UserRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="edit-user-fullname"
                value={form.fullName}
                onChange={(event) =>
                  setForm({ ...form, fullName: event.target.value })
                }
                className="h-9.5 pl-9"
                disabled={isPending}
              />
            </div>
            {fieldErrors.fullName ? (
              <p className="text-xs text-destructive">{fieldErrors.fullName}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-user-email">Email đăng nhập</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="edit-user-email"
                value={user.email}
                readOnly
                className="h-9.5 bg-muted/50 pl-9"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Email là định danh đăng nhập và không thể chỉnh sửa.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-user-phone">Số điện thoại</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="edit-user-phone"
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
                className="h-9.5 pl-9"
                disabled={isPending}
              />
            </div>
            {fieldErrors.phone ? (
              <p className="text-xs text-destructive">{fieldErrors.phone}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-user-role">Vai trò</Label>
            <select
              id="edit-user-role"
              value={form.role}
              disabled={isAdmin || isPending}
              onChange={(event) =>
                setForm({ ...form, role: event.target.value as UserRole })
              }
              className="h-9.5 w-full rounded-md border bg-background px-3 text-sm disabled:cursor-not-allowed disabled:bg-muted/50"
            >
              {isAdmin ? (
                <option value="admin">{USER_ROLE_LABELS.admin}</option>
              ) : (
                MANAGED_USER_ROLE_OPTIONS.filter(
                  (option) => option.value !== 'admin',
                ).map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))
              )}
            </select>
            {isAdmin ? (
              <p className="text-[11px] text-muted-foreground">
                Vai trò admin chỉ thay đổi qua quy trình chuyển quyền riêng.
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Hủy bỏ
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isPending} className="gap-2">
              {isPending ? (
                <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
              ) : null}
              {isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
