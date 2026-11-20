import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function ReviewSectionHeading({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-emerald-800">
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full bg-emerald-600"
        />
        {title}
      </h3>
      {hint ? (
        <p className="text-[11px] leading-[16.5px] text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function ReviewSubsection({
  title,
  hint,
  hintTone = 'muted',
  surface = 'default',
  children,
}: {
  title: string;
  hint?: string;
  hintTone?: 'muted' | 'accent';
  surface?: 'default' | 'muted';
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-2.5 rounded-[4px] border border-slate-200 p-4',
        surface === 'muted' ? 'bg-slate-50/60' : 'bg-white',
      )}
    >
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b pb-2.5',
          surface === 'muted' ? 'border-slate-200' : 'border-slate-100',
        )}
      >
        <h4 className="flex items-center gap-1.5 text-xs font-semibold leading-4 text-slate-800">
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full bg-emerald-600"
          />
          {title}
        </h4>
        {hint ? (
          <p
            className={cn(
              'text-[11px] leading-4',
              hintTone === 'accent'
                ? 'font-medium text-emerald-700'
                : 'text-slate-400',
            )}
          >
            {hint}
          </p>
        ) : null}
      </header>
      {children}
    </section>
  );
}

export function ReviewTag({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: 'neutral' | 'success';
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] leading-4',
        tone === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-slate-200 bg-slate-100 text-slate-700',
        className,
      )}
    >
      {children}
    </span>
  );
}

type MetricTone = 'default' | 'highlight';

/** Tile with the unit inline after the value. */
export function ReviewInlineMetric({
  label,
  value,
  unit,
  tone = 'default',
  surface = 'muted',
}: {
  label: string;
  value: string;
  unit: string;
  tone?: MetricTone;
  surface?: 'muted' | 'card';
}) {
  const highlighted = tone === 'highlight';

  return (
    <div
      className={cn(
        'flex min-h-16 min-w-0 flex-col justify-between gap-1 rounded-[4px] border p-3',
        surface === 'card'
          ? cn(
              'bg-white',
              highlighted ? 'border-emerald-200' : 'border-slate-200',
            )
          : highlighted
            ? 'border-emerald-100 bg-emerald-50/40'
            : 'border-slate-100 bg-slate-50/70',
      )}
    >
      <span className="text-[11px] leading-4 text-slate-500">{label}</span>
      <span className="flex flex-wrap items-baseline gap-x-1">
        <span
          className={cn(
            'text-sm leading-5',
            surface === 'card' ? 'font-bold' : 'font-semibold',
            highlighted
              ? surface === 'card'
                ? 'text-emerald-700'
                : 'font-bold text-emerald-800'
              : surface === 'card'
                ? 'text-slate-900'
                : 'text-slate-800',
          )}
        >
          {value}
        </span>
        <span
          className={cn(
            'text-xs leading-4',
            highlighted && surface === 'muted'
              ? 'text-emerald-700'
              : 'text-slate-500',
          )}
        >
          {unit}
        </span>
      </span>
    </div>
  );
}
