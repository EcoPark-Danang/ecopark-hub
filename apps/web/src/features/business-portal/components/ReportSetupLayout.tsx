import type { ReactNode } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import { ArrowLeft, ArrowRight, CircleHelp, Leaf, Loader2 } from 'lucide-react';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

/**
 * Static building blocks shared by Step 0 and its loading state so both
 * render the exact same card frame, copy, labels and actions.
 */

export const REPORT_SETUP_FIELD_CLASS =
  'h-11 rounded-lg border-0 bg-surface-container-low pl-10 text-sm text-[#0b1c30] shadow-none';

export function ReportSetupCard({
  children,
  busy = false,
}: {
  children: ReactNode;
  busy?: boolean;
}) {
  return (
    <main
      aria-busy={busy || undefined}
      className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-gradient-to-b from-[rgba(239,244,255,0.4)] to-[#f8f9ff] px-4 py-16 sm:px-6"
    >
      <div className="relative w-full max-w-[540px] pb-4">
        <div
          aria-hidden="true"
          className="absolute -left-12 -top-12 size-48 rounded-full bg-[rgba(0,105,72,0.1)] blur-[64px]"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-10 -right-10 size-44 rounded-full bg-[rgba(134,242,228,0.2)] blur-[64px]"
        />

        <section className="relative overflow-hidden rounded-xl bg-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]">
          <div
            aria-hidden="true"
            className="h-1.5 w-full bg-gradient-to-r from-[#006948] via-[#00855d] to-[#006a61]"
          />

          <div className="flex flex-col gap-6 p-6 sm:p-8">
            <header className="flex flex-col items-center gap-2.5 text-center">
              <span className="inline-flex items-center rounded-full bg-surface-container-low px-3 py-1 text-[#006948]">
                <Leaf aria-hidden="true" className="size-3 fill-current" />
              </span>
              <h1 className="text-2xl font-semibold leading-8 tracking-[-0.6px] text-[#0b1c30]">
                Khởi Tạo Báo Cáo Khảo Sát
              </h1>
              <p className="max-w-[440px] text-sm leading-5 text-[#3d4a42]">
                Vui lòng chọn doanh nghiệp và kỳ khảo sát tương ứng để thiết lập
                dữ liệu đánh giá và bắt đầu quy trình nhập liệu.
              </p>
            </header>

            {children}
          </div>
        </section>
      </div>
    </main>
  );
}

export function ReportSetupFieldLabel({
  htmlFor,
  children,
  hint,
  showHintIcon = Boolean(hint),
}: {
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
  /** Keeps the help icon visible while its tooltip text is still loading. */
  showHintIcon?: boolean;
}) {
  const hintIcon = <CircleHelp aria-hidden="true" className="size-3.5" />;

  return (
    <div className="flex items-center gap-1">
      <label
        className="text-xs font-medium tracking-[0.12px] text-[#0b1c30]"
        htmlFor={htmlFor}
      >
        {children}
      </label>
      <span aria-hidden="true" className="text-xs font-semibold text-[#ba1a1a]">
        *
      </span>
      {hint ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              aria-label={hint}
              className="inline-flex text-[#6d7a72] hover:text-[#0b1c30]"
              type="button"
            >
              {hintIcon}
            </button>
          </TooltipTrigger>
          <TooltipContent>{hint}</TooltipContent>
        </Tooltip>
      ) : showHintIcon ? (
        <span className="inline-flex text-[#6d7a72]">{hintIcon}</span>
      ) : null}
    </div>
  );
}

export function ReportSetupLeadingIcon({ children }: { children: ReactNode }) {
  return (
    <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center pl-3.5 text-[#3d4a42]">
      {children}
    </span>
  );
}

export function ReportSetupActions({
  backHref,
  disabled,
  pending = false,
}: {
  /** Omitted while the viewer's role (and therefore dashboard) is unknown. */
  backHref?: Route;
  disabled: boolean;
  pending?: boolean;
}) {
  const backContent = (
    <>
      <ArrowLeft aria-hidden="true" className="size-3.5" />
      Quay lại Dashboard
    </>
  );
  const backClassName =
    'mx-auto inline-flex items-center gap-1 text-sm text-[#3d4a42]';

  return (
    <div className="flex flex-col gap-3 pt-4">
      <button
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#006948] text-sm font-semibold text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#00563b] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#006948]/40 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={disabled}
        type="submit"
      >
        Bắt Đầu Tạo Báo Cáo
        {pending ? (
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <ArrowRight aria-hidden="true" className="size-4" />
        )}
      </button>
      {backHref ? (
        <Link
          className={`${backClassName} hover:text-[#0b1c30]`}
          href={backHref}
        >
          {backContent}
        </Link>
      ) : (
        <span aria-disabled="true" className={`${backClassName} opacity-60`}>
          {backContent}
        </span>
      )}
    </div>
  );
}
