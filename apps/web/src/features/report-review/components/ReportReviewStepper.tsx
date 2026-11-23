import Link from 'next/link';

import { Check } from 'lucide-react';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { cn } from '@/lib/utils';

import { REVIEW_STEPS, getReviewStepHref } from '../config/review-steps';

type StepState = 'current' | 'visited' | 'pending';

function StepIndicator({ state, index }: { state: StepState; index: number }) {
  if (state === 'current') {
    return (
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white shadow-[0_0_0_2px_var(--color-emerald-100),0_1px_2px_0_rgb(0_0_0/0.05)]">
        {index + 1}
      </span>
    );
  }

  if (state === 'visited') {
    return (
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-blue-300 bg-blue-50 text-blue-600">
        <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
      </span>
    );
  }

  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-medium text-slate-400">
      {index + 1}
    </span>
  );
}

const STATE_LABEL: Record<StepState, string> = {
  current: 'Đang xem',
  visited: 'Đã xem',
  pending: 'Chưa xem',
};

export function ReportReviewStepper({
  reportId,
  currentStep,
  visitedSteps,
  exceedanceCounts,
}: {
  reportId: number;
  currentStep: ReportStepKey | null;
  visitedSteps: ReadonlySet<ReportStepKey>;
  exceedanceCounts: Partial<Record<ReportStepKey, number>>;
}) {
  return (
    <nav
      aria-label="Các bước thẩm định"
      className="border-b border-slate-200 bg-white py-3"
    >
      <div className="mx-auto max-w-[1720px] overflow-x-auto px-4 [scrollbar-width:thin] sm:px-6">
        <ol className="flex min-w-[1080px] items-center">
          {REVIEW_STEPS.map((step, index) => {
            const state: StepState =
              step.key === currentStep
                ? 'current'
                : visitedSteps.has(step.key)
                  ? 'visited'
                  : 'pending';
            const exceeded = exceedanceCounts[step.key] ?? 0;
            const isLast = index === REVIEW_STEPS.length - 1;

            return (
              <li
                className={cn('flex items-center', !isLast && 'flex-1')}
                data-step-state={state}
                key={step.key}
              >
                <Link
                  aria-current={state === 'current' ? 'step' : undefined}
                  className="flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  href={getReviewStepHref(reportId, step)}
                >
                  <StepIndicator index={index} state={state} />
                  <span className="flex flex-col">
                    <span
                      className={cn(
                        'whitespace-nowrap text-xs leading-[15px]',
                        state === 'current'
                          ? 'font-bold text-emerald-800'
                          : state === 'visited'
                            ? 'font-semibold text-slate-700'
                            : 'font-medium text-slate-600',
                      )}
                    >
                      {step.shortLabel}
                    </span>
                    <span
                      className={cn(
                        'whitespace-nowrap text-[11px] leading-4',
                        state === 'current'
                          ? 'font-medium text-emerald-700'
                          : 'text-slate-400',
                      )}
                    >
                      {STATE_LABEL[state]}
                      {exceeded > 0 ? (
                        <>
                          {' · '}
                          <span className="font-semibold text-red-500">
                            {exceeded} vượt ngưỡng
                          </span>
                        </>
                      ) : null}
                    </span>
                  </span>
                </Link>
                {isLast ? null : (
                  <span aria-hidden="true" className="flex-1 px-3">
                    <span
                      className={cn(
                        'block h-0.5 w-full',
                        state === 'pending' ? 'bg-slate-200' : 'bg-emerald-200',
                      )}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
