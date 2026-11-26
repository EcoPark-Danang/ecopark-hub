'use client';

import { useState } from 'react';

import { Building2, Mail, MapPin, Pencil, Phone } from 'lucide-react';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  cycleLockedMessage,
  cycleLockedYearFromError,
} from '@/lib/api/error-presentation';

import { BUSINESS_OPERATING_STATUSES } from '../constants';
import { useBusinessCycleOptions } from '../hooks/useBusinessCycleOptions';
import {
  type UpdateBusinessInput,
  updateBusinessInputSchema,
} from '../schemas';
import type { Business } from '../types';

type EditBusinessDialogProps = {
  business: Business | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onSubmitAction: (data: UpdateBusinessInput) => void;
  isPending?: boolean;
  submitError?: unknown;
};

type FormState = {
  name: string;
  email: string;
  phone: string;
  address: string;
  operatingStatus: Business['operatingStatus'];
  isFdi: boolean;
  reportCycleTypeId: string;
};

function initialForm(business: Business): FormState {
  return {
    name: business.name,
    email: business.email ?? '',
    phone: business.phone ?? '',
    address: business.address ?? '',
    operatingStatus: business.operatingStatus,
    isFdi: business.isFdi,
    reportCycleTypeId:
      business.reportCycleTypeId == null
        ? ''
        : String(business.reportCycleTypeId),
  };
}

export function EditBusinessDialog({
  business,
  open,
  onOpenChangeAction,
  onSubmitAction,
  isPending = false,
  submitError,
}: EditBusinessDialogProps) {
  const [form, setForm] = useState<FormState | null>(() =>
    business ? initialForm(business) : null,
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorDismissed, setErrorDismissed] = useState(false);
  const { options: cycleOptions } = useBusinessCycleOptions();

  if (!business || !form) return null;

  const lockedYear = business.reportCycleLockedYear ?? null;
  const cycleLocked = lockedYear !== null;
  const errorYear = errorDismissed
    ? null
    : cycleLockedYearFromError(submitError, lockedYear);
  const cycleMessageYear = cycleLocked ? lockedYear : errorYear;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = updateBusinessInputSchema.safeParse({
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
      operatingStatus: form.operatingStatus,
      isFdi: form.isFdi,
      ...(form.reportCycleTypeId &&
      !cycleLocked &&
      form.reportCycleTypeId !== initialForm(business).reportCycleTypeId
        ? { reportCycleTypeId: Number(form.reportCycleTypeId) }
        : {}),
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
    setErrorDismissed(false);
    onSubmitAction(parsed.data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-2xl">
        <DialogHeader className="gap-2 text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Pencil className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                Chỉnh sửa doanh nghiệp
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                Cập nhật thông tin quản lý của {business.name}.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-business-name">Tên doanh nghiệp</Label>
            <Input
              id="edit-business-name"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              disabled={isPending}
              startIcon={<Building2 />}
            />
            {fieldErrors.name ? (
              <p className="text-xs text-destructive">{fieldErrors.name}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-business-tax-code">Mã số thuế</Label>
            <Input
              id="edit-business-tax-code"
              value={business.taxCode}
              readOnly
              className="bg-muted/50"
            />
            <p className="text-[11px] text-muted-foreground">
              Mã số thuế là định danh và không thể chỉnh sửa.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-business-zone">Khu công nghiệp</Label>
            <Input
              id="edit-business-zone"
              value={business.zoneName}
              readOnly
              className="bg-muted/50"
            />
            <p className="text-[11px] text-muted-foreground">
              Khu công nghiệp giữ nguyên sau khi tạo.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-business-email">Email liên hệ</Label>
            <Input
              id="edit-business-email"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              disabled={isPending}
              startIcon={<Mail />}
            />
            {fieldErrors.email ? (
              <p className="text-xs text-destructive">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-business-phone">Số điện thoại</Label>
            <Input
              id="edit-business-phone"
              value={form.phone}
              onChange={(event) =>
                setForm({ ...form, phone: event.target.value })
              }
              disabled={isPending}
              startIcon={<Phone />}
            />
            {fieldErrors.phone ? (
              <p className="text-xs text-destructive">{fieldErrors.phone}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-business-address">
              Địa chỉ cơ sở sản xuất
            </Label>
            <Input
              id="edit-business-address"
              value={form.address}
              onChange={(event) =>
                setForm({ ...form, address: event.target.value })
              }
              disabled={isPending}
              startIcon={<MapPin />}
            />
            {fieldErrors.address ? (
              <p className="text-xs text-destructive">{fieldErrors.address}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-business-status">Trạng thái hoạt động</Label>
            <Select
              value={form.operatingStatus}
              disabled={isPending}
              onValueChange={(value) =>
                setForm({
                  ...form,
                  operatingStatus: value as Business['operatingStatus'],
                })
              }
            >
              <SelectTrigger id="edit-business-status">
                <SelectValue placeholder="Chọn trạng thái" />
              </SelectTrigger>
              <SelectContent>
                {BUSINESS_OPERATING_STATUSES.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-business-cycle">Chu kỳ báo cáo</Label>
            <Select
              value={form.reportCycleTypeId}
              disabled={isPending || cycleLocked}
              onValueChange={(value) => {
                setErrorDismissed(true);
                setForm({ ...form, reportCycleTypeId: value });
              }}
            >
              <SelectTrigger id="edit-business-cycle">
                <SelectValue placeholder="Chọn chu kỳ" />
              </SelectTrigger>
              <SelectContent>
                {cycleOptions.map((option) => (
                  <SelectItem key={option.id} value={String(option.id)}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {cycleMessageYear === null ? null : (
              <p
                className={
                  cycleLocked
                    ? 'text-[11px] text-muted-foreground'
                    : 'text-xs text-destructive'
                }
              >
                {cycleLockedMessage(cycleMessageYear)}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 pt-2 sm:col-span-2">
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
