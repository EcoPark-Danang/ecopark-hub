import type { FormHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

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
