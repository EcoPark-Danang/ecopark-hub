'use client';

import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Send,
  ShieldCheck,
  Trash2,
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
import { INVITATION_EXPIRY_HOURS } from '@/config/invitation';

import type { Business } from '../types';
import { BusinessStatusBadge } from './BusinessStatusBadge';

type BusinessDrawerProps = {
  business: Business | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onSendInvitationClickAction: (business: Business) => void;
  canEdit: boolean;
  canDelete: boolean;
  onEditClickAction: (business: Business) => void;
  onDeleteClickAction: (business: Business) => void;
};

export function BusinessDrawer({
  business,
  open,
  onOpenChangeAction,
  onSendInvitationClickAction,
  canEdit,
  canDelete,
  onEditClickAction,
  onDeleteClickAction,
}: BusinessDrawerProps) {
  if (!business) {
    return null;
  }

  const isUninvited = business.invitationStatus === 'uninvited';
  const isPending =
    business.invitationStatus === 'invited' ||
    business.invitationStatus === 'expired';
  const isActive =
    business.invitationStatus === 'active' ||
    business.invitationStatus === 'onboarded';

  return (
    <Sheet open={open} onOpenChange={onOpenChangeAction}>
      <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col h-full bg-background">
        <SheetHeader className="p-6 pb-4 border-b text-left space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <BusinessStatusBadge status={business.invitationStatus} />
            {business.isFdi ? (
              <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                FDI
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground font-mono">
              MST: {business.taxCode}
            </span>
          </div>

          <div>
            <SheetTitle className="text-xl font-bold leading-snug text-foreground break-words">
              {business.name}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
              <Building2 className="size-3.5" />
              <span>{business.zoneName}</span>
            </SheetDescription>
          </div>
          {canEdit || canDelete ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {canEdit ? (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => onEditClickAction(business)}
                >
                  <Pencil className="size-3.5" />
                  Chỉnh sửa
                </Button>
              ) : null}
              {canDelete ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
                  onClick={() => onDeleteClickAction(business)}
                >
                  <Trash2 className="size-3.5" />
                  Xóa
                </Button>
              ) : null}
            </div>
          ) : null}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="rounded-xl border bg-muted/20 p-4.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Tài khoản Cổng Portal
              </span>
              <BusinessStatusBadge status={business.invitationStatus} />
            </div>

            {isUninvited ? (
              <>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Doanh nghiệp này chưa được phát hành thư kích hoạt. Quản trị
                  viên cần gửi email để cung cấp quyền truy cập.
                </p>
                <Button
                  type="button"
                  className="w-full gap-2 mt-1"
                  onClick={() => {
                    onOpenChangeAction(false);
                    onSendInvitationClickAction(business);
                  }}
                >
                  <Send className="size-4" />
                  Gửi thư kích hoạt tài khoản
                </Button>
              </>
            ) : isPending ? (
              <>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {business.invitationStatus === 'invited'
                    ? `Đã gửi email kích hoạt. Đang chờ doanh nghiệp thiết lập mật khẩu trong vòng ${INVITATION_EXPIRY_HOURS} giờ.`
                    : `Liên kết kích hoạt đã hết hạn quá ${INVITATION_EXPIRY_HOURS} giờ. Cần gửi lại liên kết mới cho doanh nghiệp.`}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2 mt-1 border-primary/30 text-primary hover:bg-primary/5"
                  onClick={() => {
                    onOpenChangeAction(false);
                    onSendInvitationClickAction(business);
                  }}
                >
                  <Send className="size-4" />
                  Gửi lại thư kích hoạt
                </Button>
              </>
            ) : isActive ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      Tài khoản đang hoạt động bình thường
                    </p>
                    <p className="text-emerald-700/80 dark:text-emerald-300/80">
                      Doanh nghiệp đã kích hoạt thành công và có quyền truy cập
                      vào cổng portal.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    onOpenChangeAction(false);
                    onSendInvitationClickAction(business);
                  }}
                >
                  <KeyRound className="size-3.5" />
                  Gửi lại email kích hoạt / đổi mật khẩu
                </Button>
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Thông tin liên hệ
            </h4>

            <div className="divide-y rounded-xl border bg-card">
              <div className="flex items-start gap-3 p-3.5">
                <Mail className="size-4 shrink-0 text-primary mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Email nhận thông báo / kích hoạt
                  </p>
                  <p className="text-sm font-semibold text-foreground break-all mt-0.5">
                    {business.email ?? (
                      <span className="italic text-muted-foreground font-normal">
                        Chưa cập nhật
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5">
                <Phone className="size-4 shrink-0 text-muted-foreground mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Số điện thoại
                  </p>
                  <p className="text-sm font-medium text-foreground mt-0.5">
                    {business.phone ?? (
                      <span className="italic text-muted-foreground font-normal">
                        Chưa cập nhật
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5">
                <MapPin className="size-4 shrink-0 text-muted-foreground mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Địa chỉ cơ sở sản xuất
                  </p>
                  <p className="text-xs font-normal text-foreground leading-relaxed mt-0.5 break-words">
                    {business.address ?? (
                      <span className="italic text-muted-foreground">
                        Chưa cập nhật
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Thông tin quản lý KCN
            </h4>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border bg-card p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Building2 className="size-3.5" />
                  <span>Khu công nghiệp</span>
                </div>
                <p className="font-semibold text-foreground text-sm truncate">
                  {business.zoneName}
                </p>
              </div>

              <div className="rounded-xl border bg-card p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <ShieldCheck className="size-3.5" />
                  <span>Trạng thái sản xuất</span>
                </div>
                <p className="font-semibold text-foreground text-sm">
                  {business.operatingStatus === 'active'
                    ? 'Đang hoạt động'
                    : business.operatingStatus === 'temporarily_closed'
                      ? 'Tạm dừng'
                      : 'Đóng cửa'}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between py-1">
              <span className="flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                <span>Ngày nhập liệu vào hệ thống:</span>
              </span>
              <span className="font-mono font-medium text-foreground">
                {new Date(business.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>

            {business.invitedAt ? (
              <div className="flex items-center justify-between py-1">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  <span>Lần gửi thư gần nhất:</span>
                </span>
                <span className="font-mono font-medium text-foreground">
                  {new Date(business.invitedAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
            ) : null}

            {business.onboardedAt ? (
              <div className="flex items-center justify-between py-1">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  <span>Thời điểm xác nhận thông tin:</span>
                </span>
                <span className="font-mono font-medium text-foreground">
                  {new Date(business.onboardedAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
