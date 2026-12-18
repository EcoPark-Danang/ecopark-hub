'use client';

import { useState } from 'react';

import {
  Building2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Send,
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
import { toUserError } from '@/lib/api/error-presentation';

import { BUSINESS_MESSAGES } from '../messages';
import { sendInvitationRequestSchema } from '../schemas';
import type { Business } from '../types';
import { BusinessStatusBadge } from './BusinessStatusBadge';

type SendInvitationDialogProps = {
  business: Business | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  /** `email` is passed only when it differs from the business email. */
  onConfirmAction: (business: Business, email?: string) => void;
  isPending?: boolean;
  submitError?: unknown;
};

const EMAIL_INPUT_ID = 'invitation-email';

export function SendInvitationDialog({
  business,
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
  submitError,
}: SendInvitationDialogProps) {
  const [emailInput, setEmailInput] = useState(business?.email ?? '');

  if (!business) {
    return null;
  }

  const isResend =
    business.invitationStatus === 'invited' ||
    business.invitationStatus === 'expired';
  // Resending to an account that has not activated may correct its email.
  const showEmailField = !business.email || isResend;
  const email = emailInput.trim().toLowerCase();
  const emailValid = sendInvitationRequestSchema.safeParse({ email }).success;
  const emailChanged = email !== (business.email ?? '').toLowerCase();
  const serverEmailIssue = submitError
    ? toUserError(submitError, 'form').fieldIssues.find(
        (issue) => issue.path === 'email',
      )?.message
    : undefined;
  const emailError =
    serverEmailIssue ??
    (email && !emailValid
      ? BUSINESS_MESSAGES.validation.emailInvalid
      : undefined);
  const canSend =
    !isPending && (showEmailField ? emailValid : Boolean(business.email));

  const handleConfirm = () => {
    if (showEmailField && emailChanged) {
      onConfirmAction(business, email);
      return;
    }
    onConfirmAction(business);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="p-6 sm:max-w-lg gap-5">
        <DialogHeader className="gap-2 sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mail className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold leading-tight">
                {isResend
                  ? 'Gửi lại thư kích hoạt tài khoản'
                  : 'Xác nhận gửi thư kích hoạt'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Kiểm tra thông tin nhận thư trước khi hệ thống phát hành liên
                kết.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3.5 rounded-xl border bg-muted/20 p-4.5">
          <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
            <div className="min-w-0 flex-1 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Doanh nghiệp
              </span>
              <h4 className="text-base font-bold text-foreground leading-snug break-words">
                {business.name}
              </h4>
            </div>
            <div className="shrink-0 pt-0.5">
              <BusinessStatusBadge status={business.invitationStatus} />
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs py-1">
              <div className="flex items-center gap-2">
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">Mã số thuế:</span>
                <span className="font-mono font-semibold text-foreground">
                  {business.taxCode}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Building2 className="size-4 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">KCN:</span>
                <span className="font-medium text-foreground">
                  {business.zoneName}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/[0.04] p-3">
              <div className="flex items-start gap-2.5">
                <Mail className="size-4 shrink-0 text-primary mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                    Email người nhận kích hoạt
                  </p>
                  {showEmailField ? (
                    <div className="mt-1.5 space-y-1">
                      <Label htmlFor={EMAIL_INPUT_ID} className="sr-only">
                        Email nhận thư kích hoạt
                      </Label>
                      <Input
                        id={EMAIL_INPUT_ID}
                        type="email"
                        inputMode="email"
                        autoComplete="off"
                        placeholder="email@doanhnghiep.vn"
                        value={emailInput}
                        onChange={(event) => setEmailInput(event.target.value)}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={
                          emailError ? `${EMAIL_INPUT_ID}-error` : undefined
                        }
                        disabled={isPending}
                      />
                      {emailError ? (
                        <p
                          id={`${EMAIL_INPUT_ID}-error`}
                          className="text-xs text-destructive"
                        >
                          {emailError}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-0.5 font-semibold text-foreground break-all text-sm">
                      {business.email}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {business.phone || business.address ? (
              <div className="space-y-1.5 pt-1 text-xs text-muted-foreground">
                {business.phone ? (
                  <div className="flex items-center gap-2">
                    <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                    <span>Số điện thoại:</span>
                    <span className="font-medium text-foreground">
                      {business.phone}
                    </span>
                  </div>
                ) : null}

                {business.address ? (
                  <div className="flex items-start gap-2">
                    <MapPin className="size-3.5 shrink-0 text-muted-foreground mt-0.5" />
                    <span className="shrink-0">Địa chỉ:</span>
                    <span className="text-foreground/90 break-words leading-relaxed">
                      {business.address}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200">
          <Clock className="size-4.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold text-amber-900 dark:text-amber-300">
              {`Thời hạn hiệu lực của liên kết: ${INVITATION_EXPIRY_HOURS} giờ`}
            </p>
            <p className="text-muted-foreground dark:text-amber-200/80">
              Doanh nghiệp sẽ mở email, nhấp vào liên kết bảo mật để thiết lập
              mật khẩu đăng nhập cổng portal.
              {isResend ? ' Liên kết cũ sẽ tự động bị hủy hiệu lực.' : ''}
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
            disabled={!canSend}
            onClick={handleConfirm}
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
                {isResend ? 'Xác nhận gửi lại' : 'Xác nhận gửi email'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
