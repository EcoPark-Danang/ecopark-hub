import { Building2, CheckCircle2, Mail, UserRound } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import type { ActivationPreview } from '../schemas';

type ValidActivationPreview = Extract<ActivationPreview, { status: 'valid' }>;

type ActivationRecipientCardProps = {
  preview: ValidActivationPreview;
};

export function ActivationRecipientCard({
  preview,
}: ActivationRecipientCardProps) {
  return (
    <section
      aria-labelledby="activation-recipient-title"
      className="rounded-lg bg-surface-container-low p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          className="text-xs font-bold uppercase tracking-wide text-muted-foreground"
          id="activation-recipient-title"
        >
          {preview.recipient.kind === 'business'
            ? 'ĐƠN VỊ TIẾP NHẬN KÍCH HOẠT'
            : 'TÀI KHOẢN CÁN BỘ'}
        </p>
        <Badge
          className="bg-primary/10 text-primary hover:bg-primary/10"
          variant="secondary"
        >
          <CheckCircle2 aria-hidden="true" />
          Đã xác thực email
        </Badge>
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-foreground">
        {preview.recipient.name}
      </p>

      <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
        {preview.recipient.kind === 'business' ? (
          <div className="flex min-w-0 items-center gap-2">
            <Building2 aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">
              Mã số thuế: {preview.recipient.taxCode}
            </span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <UserRound aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">Tài khoản cán bộ</span>
          </div>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <Mail aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{preview.maskedEmail}</span>
        </div>
      </div>
    </section>
  );
}
