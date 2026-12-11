import type { ReactNode } from 'react';

import type { Route } from 'next';
import Link from 'next/link';

import { FileText } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { EMPTY_INFO_VALUE } from '../utils/business-information.mapper';

export function InfoSectionCard({
  title,
  description,
  icon,
  action,
  children,
  className,
}: {
  title: string;
  description?: string | undefined;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            {icon}
            <span>{title}</span>
          </CardTitle>
          {description ? (
            <CardDescription>{description}</CardDescription>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function InfoField({
  label,
  value,
  hint,
  className,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  hint?: string | undefined;
  className?: string | undefined;
  valueClassName?: string | undefined;
}) {
  const isEmpty = value === null || value === undefined || value === '';

  return (
    <div className={cn('min-w-0 space-y-1', className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'text-sm font-medium text-foreground break-words',
          valueClassName,
        )}
      >
        {isEmpty ? (
          <span className="font-normal text-muted-foreground">
            {EMPTY_INFO_VALUE}
          </span>
        ) : (
          value
        )}
      </dd>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function MetricTile({
  label,
  value,
  unit,
  hint,
  tone = 'default',
}: {
  label: string;
  value: string;
  unit?: string | undefined;
  hint?: string | undefined;
  tone?: 'default' | 'highlight';
}) {
  const highlighted = tone === 'highlight';

  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-1.5 rounded-lg border p-3.5',
        highlighted
          ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/30'
          : 'bg-muted/30',
      )}
    >
      <span
        className={cn(
          'text-xs font-medium',
          highlighted
            ? 'text-emerald-800 dark:text-emerald-300'
            : 'text-muted-foreground',
        )}
      >
        {label}
      </span>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span
          className={cn(
            'text-lg font-bold tabular-nums',
            highlighted
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-foreground',
          )}
        >
          {value}
        </span>
        {unit ? (
          <span className="text-xs text-muted-foreground">{unit}</span>
        ) : null}
      </p>
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}

export function CompliancePill({
  positive,
  positiveLabel,
  negativeLabel,
}: {
  positive: boolean | null;
  positiveLabel: string;
  negativeLabel: string;
}) {
  if (positive === null) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        Chưa khai báo
      </Badge>
    );
  }

  return positive ? (
    <Badge
      variant="outline"
      className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
    >
      {positiveLabel}
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
    >
      {negativeLabel}
    </Badge>
  );
}

export function EmptyReportSectionNotice({
  title,
  description,
  ctaLabel = 'Thực hiện báo cáo',
}: {
  title: string;
  description: string;
  ctaLabel?: string;
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={
        <Button asChild size="sm">
          <Link href={'/doanh-nghiep/bao-cao/nop-bao-cao' as Route}>
            <FileText aria-hidden="true" className="size-4" />
            {ctaLabel}
          </Link>
        </Button>
      }
    />
  );
}
