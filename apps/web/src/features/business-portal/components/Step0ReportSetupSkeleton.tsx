import { Building2, CalendarDays } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';

import {
  ReportSetupActions,
  ReportSetupCard,
  ReportSetupFieldLabel,
  ReportSetupLeadingIcon,
} from './ReportSetupLayout';

/**
 * Loading state for Step 0: the static copy, labels and actions render
 * immediately; only the data-driven fields show skeleton placeholders.
 */
export function Step0ReportSetupSkeleton() {
  return (
    <ReportSetupCard busy>
      <div className="flex flex-col" data-testid="step0-report-setup-skeleton">
        <div className="flex flex-col gap-1.5">
          <ReportSetupFieldLabel showHintIcon>
            Doanh nghiệp
          </ReportSetupFieldLabel>
          <div className="relative">
            <ReportSetupLeadingIcon>
              <Building2 aria-hidden="true" className="size-4 opacity-40" />
            </ReportSetupLeadingIcon>
            <Skeleton
              aria-label="Đang tải danh sách doanh nghiệp"
              className="h-11 w-full rounded-lg bg-surface-container-low"
              role="status"
            />
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-1.5">
          <ReportSetupFieldLabel>Kỳ Báo cáo</ReportSetupFieldLabel>
          <div className="relative">
            <ReportSetupLeadingIcon>
              <CalendarDays aria-hidden="true" className="size-4 opacity-40" />
            </ReportSetupLeadingIcon>
            <Skeleton
              aria-label="Đang tải kỳ báo cáo"
              className="h-11 w-full rounded-lg bg-surface-container-low"
              role="status"
            />
          </div>
          <div className="pt-0.5">
            <Skeleton className="h-[18px] w-56" />
          </div>
        </div>

        <ReportSetupActions disabled />
      </div>
    </ReportSetupCard>
  );
}
