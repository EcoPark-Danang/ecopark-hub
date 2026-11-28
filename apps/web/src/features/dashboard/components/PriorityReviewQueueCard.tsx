import type { Route } from 'next';
import Link from 'next/link';

import { AlertTriangle, ArrowRight } from 'lucide-react';

import type { ReportReviewQueueItem } from '@ecopark-hub/api-contract';

import { EmptyState } from '@/components/shared/EmptyState';
import {
  REVIEW_STEPS,
  formatReviewDateTime,
  getReviewStepHref,
} from '@/features/report-review';
import { cn } from '@/lib/utils';

export type PriorityReviewQueueCardProps = {
  items: readonly ReportReviewQueueItem[];
  total: number;
  errorMessage?: string | null | undefined;
  viewAllHref?: Route | undefined;
  className?: string | undefined;
};

function ClipboardAlertIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <rect height="4" rx="1" ry="1" width="8" x="8" y="2" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 10v4" />
      <path d="M12 18h.01" />
    </svg>
  );
}

export function PriorityReviewQueueCard({
  items,
  total,
  errorMessage,
  viewAllHref = '/bao-cao/duyet',
  className,
}: PriorityReviewQueueCardProps) {
  const firstStep = REVIEW_STEPS[0];

  return (
    <section
      aria-labelledby="priority-review-queue-heading"
      className={cn(
        'rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-2.5">
          <ClipboardAlertIcon />
          <h2
            className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
            id="priority-review-queue-heading"
          >
            Báo cáo cần thẩm định ưu tiên
          </h2>
          {!errorMessage ? (
            <span
              aria-label={`${items.length} báo cáo cần thẩm định ưu tiên`}
              className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-800 px-2 text-xs font-semibold tabular-nums text-white dark:bg-emerald-600"
            >
              {items.length}
            </span>
          ) : null}
        </div>

        <Link
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-900 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-emerald-400 dark:hover:text-emerald-300"
          href={viewAllHref}
        >
          <span>{total > 0 ? `Xem tất cả (${total})` : 'Xem tất cả'}</span>
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {errorMessage ? (
        <div
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          role="alert"
        >
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <div className="space-y-1">
            <p className="font-medium">
              Không thể tải danh sách báo cáo cần thẩm định.
            </p>
            <p className="text-xs text-destructive/80">{errorMessage}</p>
          </div>
        </div>
      ) : items.length > 0 ? (
        <ul className="divide-y divide-border/80">
          {items.map((item, index) => {
            const reviewHref = getReviewStepHref(item.id, firstStep);
            const isTopPriority = index === 0;

            return (
              <li key={item.id}>
                <Link
                  className="group -mx-2 flex flex-col gap-3 rounded-xl px-2 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:-mx-3 sm:flex-row sm:items-center sm:justify-between sm:px-3"
                  href={reviewHref}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Kỳ báo cáo: {item.period.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-muted-foreground/60"
                      >
                        •
                      </span>
                      <span className="text-muted-foreground">
                        Nộp lúc: {formatReviewDateTime(item.submittedAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-base">
                      <span className="font-medium text-foreground">
                        {item.business.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-muted-foreground/60"
                      >
                        •
                      </span>
                      <span className="text-muted-foreground">
                        {item.business.zone.name}
                      </span>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors',
                      isTopPriority
                        ? 'bg-emerald-800 text-white group-hover:bg-emerald-900 dark:bg-emerald-600 dark:group-hover:bg-emerald-500'
                        : 'bg-surface-container-low text-emerald-800 group-hover:bg-emerald-800 group-hover:text-white dark:text-emerald-300 dark:group-hover:bg-emerald-600 dark:group-hover:text-white',
                    )}
                  >
                    <span>Thẩm định</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          description="Hiện chưa có báo cáo nào đang chờ thẩm định."
          title="Không có báo cáo cần thẩm định"
        />
      )}
    </section>
  );
}
