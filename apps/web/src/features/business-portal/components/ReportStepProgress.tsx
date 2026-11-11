'use client';

import { useEffect, useRef } from 'react';

import { Check } from 'lucide-react';

import {
  REPORTING_STEPS,
  type ReportingStepKey,
} from '../config/reporting-steps';

type ReportStepProgressProps = {
  currentStep: ReportingStepKey;
  completedSteps: readonly ReportingStepKey[];
};

export function ReportStepProgress({
  currentStep,
  completedSteps,
}: ReportStepProgressProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const currentStepRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeStep = currentStepRef.current;

    if (!container || !activeStep || typeof container.scrollTo !== 'function') {
      return;
    }

    let cancelled = false;

    const centerActiveStep = () => {
      if (cancelled) {
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const activeStepRect = activeStep.getBoundingClientRect();
      const centeredLeft =
        container.scrollLeft +
        activeStepRect.left -
        containerRect.left -
        (container.clientWidth - activeStepRect.width) / 2;
      const maxScrollLeft = Math.max(
        container.scrollWidth - container.clientWidth,
        0,
      );
      const left = Math.min(Math.max(centeredLeft, 0), maxScrollLeft);

      container.scrollTo({ behavior: 'smooth', left });
    };

    centerActiveStep();
    const frameId = requestAnimationFrame(centerActiveStep);
    void document.fonts?.ready.then(centerActiveStep);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
  }, [currentStep]);

  return (
    <nav aria-label="Tiến trình biểu mẫu" className="w-full min-w-0">
      <div
        className="min-w-0 max-w-full overflow-x-auto border-b border-slate-100 pb-3 pt-1 [scrollbar-width:thin]"
        ref={scrollContainerRef}
      >
        <ol className="flex w-max min-w-full items-center gap-2 px-1 sm:gap-3">
          {REPORTING_STEPS.map((step, index) => {
            const completed = completedSteps.includes(step.key);
            const current = step.key === currentStep;
            const state = completed
              ? 'completed'
              : current
                ? 'current'
                : 'waiting';

            return (
              <li
                aria-label={`${index + 1}. ${step.displayLabel}`}
                className="flex shrink-0 items-center gap-2 sm:gap-3"
                data-step-key={step.key}
                key={step.key}
                ref={current ? currentStepRef : undefined}
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-current={current ? 'step' : undefined}
                    className={
                      state === 'completed'
                        ? 'flex size-8 items-center justify-center rounded-full border border-emerald-600 bg-emerald-50 text-emerald-600'
                        : state === 'current'
                          ? 'flex size-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white shadow-sm'
                          : 'flex size-8 items-center justify-center rounded-full border border-slate-300 bg-white text-sm text-slate-400'
                    }
                  >
                    {completed ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span
                    className={
                      state === 'current' || state === 'completed'
                        ? 'whitespace-nowrap text-xs font-semibold text-slate-900'
                        : 'whitespace-nowrap text-xs font-medium text-slate-600'
                    }
                    data-step-state={state}
                  >
                    {step.displayLabel}
                  </span>
                </div>
                {index < REPORTING_STEPS.length - 1 ? (
                  <div
                    aria-hidden="true"
                    className={`h-0.5 w-8 shrink-0 sm:w-12 ${
                      completed ? 'bg-emerald-600' : 'bg-slate-200'
                    }`}
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
