import type { FormHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function ReportStepHeader({
  eyebrow,
  title,
  className,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'mx-auto max-w-3xl space-y-1 border-b border-slate-100 pb-4',
        className,
      )}
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
        {eyebrow}
      </span>
      <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {title}
      </h2>
    </section>
  );
}

export function ReportStepForm({
  children,
  className,
  ...props
}: FormHTMLAttributes<HTMLFormElement>) {
  return (
    <form className={cn('mx-auto max-w-3xl space-y-6', className)} {...props}>
      {children}
    </form>
  );
}
