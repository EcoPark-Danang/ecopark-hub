import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
  REVIEW_STEPS,
  type ReviewStepConfig,
  getReviewStepHref,
} from '../config/review-steps';

const QUICK_NAV_CLASS =
  'h-[26px] rounded-[4px] border-slate-200 bg-transparent px-2.5 text-xs font-normal text-slate-600 shadow-none hover:bg-slate-50';

function QuickNavLink({
  reportId,
  step,
  label,
}: {
  reportId: number;
  step: ReviewStepConfig | undefined;
  label: string;
}) {
  if (!step) {
    return (
      <Button
        className={QUICK_NAV_CLASS}
        disabled
        type="button"
        variant="outline"
      >
        {label}
      </Button>
    );
  }

  return (
    <Button asChild className={QUICK_NAV_CLASS} variant="outline">
      <Link href={getReviewStepHref(reportId, step)}>{label}</Link>
    </Button>
  );
}

export function ReportReviewFooter({
  reportId,
  stepIndex,
  visitedCount,
  exceedanceCount,
  noteCount,
  onOpenConclusion,
}: {
  reportId: number;
  stepIndex: number;
  visitedCount: number;
  exceedanceCount: number;
  noteCount: number;
  onOpenConclusion: () => void;
}) {
  const total = REVIEW_STEPS.length;
  const percent = Math.round((visitedCount / total) * 100);

  return (
    <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white px-4 py-2.5 shadow-[0_4px_6px_-1px_rgb(0_0_0/0.1),0_2px_4px_-2px_rgb(0_0_0/0.1)] sm:px-6">
      <div className="mx-auto flex max-w-[1720px] items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div
            aria-label="Tiến độ rà soát"
            aria-valuemax={total}
            aria-valuemin={0}
            aria-valuenow={visitedCount}
            className="hidden h-1.5 w-32 shrink-0 overflow-hidden rounded-full bg-slate-100 sm:block"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-[width]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="whitespace-nowrap text-xs font-medium leading-4 text-slate-700">
            Đã xem{' '}
            <span className="font-bold text-slate-900">
              {visitedCount}/{total}
            </span>{' '}
            bước
          </p>
          {exceedanceCount > 0 ? (
            <p className="hidden items-center gap-1 whitespace-nowrap text-xs font-semibold leading-4 text-[#ff4d4f] md:flex">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-red-500"
              />
              {exceedanceCount} chỉ số vượt ngưỡng
            </p>
          ) : null}
          <p className="hidden whitespace-nowrap text-xs leading-4 text-slate-400 lg:block">
            {noteCount > 0 ? `${noteCount} ghi chú` : 'Không có ghi chú'}
          </p>
          <div className="hidden items-center gap-1.5 border-l border-slate-200 pl-3 md:ml-2 md:flex">
            <QuickNavLink
              label="Bước trước"
              reportId={reportId}
              step={REVIEW_STEPS[stepIndex - 1]}
            />
            <QuickNavLink
              label="Bước tiếp theo"
              reportId={reportId}
              step={REVIEW_STEPS[stepIndex + 1]}
            />
          </div>
        </div>
        <Button
          className="h-8 shrink-0 gap-1.5 rounded-[4px] bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 has-[>svg]:px-4 [&_svg]:size-3.5"
          onClick={onOpenConclusion}
          type="button"
        >
          Kết luận thẩm định
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </footer>
  );
}
