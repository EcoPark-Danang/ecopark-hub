import type { ReactNode } from 'react';

import { AlertTriangle } from 'lucide-react';

type ErrorStateProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
};

export function ErrorState({
  title = 'Không thể tải dữ liệu',
  description = 'Đã xảy ra lỗi khi tải nội dung. Vui lòng thử lại.',
  action,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex min-h-80 w-full flex-col items-center justify-center gap-6 rounded-2xl border border-destructive/20 bg-card/95 p-8 text-center shadow-xl shadow-destructive/5 backdrop-blur-sm sm:p-12"
    >
      <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-8 ring-destructive/5">
        <AlertTriangle aria-hidden="true" className="size-7" />
      </div>
      <div className="max-w-lg space-y-2">
        <h1 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
          {title}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground text-pretty sm:text-base">
          {description}
        </p>
      </div>
      {action ? (
        <div className="flex flex-wrap justify-center gap-3">{action}</div>
      ) : null}
    </div>
  );
}
