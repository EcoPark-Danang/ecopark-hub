'use client';

import { type FormEvent, useState, useTransition } from 'react';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { Building2, CalendarDays, Clock, Lock } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import {
  REPORTING_PERIOD_STATUS_LABELS,
  type ReportingPeriodOption,
  formatReportingPeriodDeadline,
} from '../config/reporting-periods';
import { REPORT_STEP_HREFS } from '../report-form-helpers';
import {
  REPORT_SETUP_FIELD_CLASS,
  ReportSetupActions,
  ReportSetupCard,
  ReportSetupFieldLabel,
  ReportSetupLeadingIcon,
} from './ReportSetupLayout';

export type ReportSetupBusinessOption = {
  id: number;
  name: string;
  taxCode: string;
};

export type Step0ReportSetupProps = {
  /** Business accounts are bound to their own company and cannot switch. */
  businessLocked: boolean;
  businesses: readonly ReportSetupBusinessOption[];
  periods: readonly ReportingPeriodOption[];
  backHref: Route;
  /** ISO timestamp used to compute the remaining days before the deadline. */
  now: string;
};

function formatBusinessLabel(business: ReportSetupBusinessOption) {
  return `${business.name} (MST: ${business.taxCode})`;
}

export function Step0ReportSetup({
  businessLocked,
  businesses,
  periods,
  backHref,
  now,
}: Step0ReportSetupProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [businessId, setBusinessId] = useState<string>(() =>
    businessLocked || businesses.length === 1
      ? String(businesses[0]?.id ?? '')
      : '',
  );
  const [periodId, setPeriodId] = useState<string>(
    () => periods.find((period) => period.status === 'open')?.id ?? '',
  );

  const lockedBusiness = businessLocked ? businesses[0] : undefined;
  const selectedPeriod = periods.find((period) => period.id === periodId);
  const canSubmit = Boolean(businessId && selectedPeriod?.status === 'open');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    const query = new URLSearchParams({ businessId, periodId });
    startTransition(() => {
      router.push(
        `${REPORT_STEP_HREFS['general-production']}?${query.toString()}` as Route,
      );
    });
  }

  return (
    <ReportSetupCard>
      <form className="flex flex-col" noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <ReportSetupFieldLabel
            hint={
              businessLocked
                ? 'Báo cáo được lập cho doanh nghiệp gắn với tài khoản của bạn.'
                : 'Chọn doanh nghiệp cần lập báo cáo khảo sát.'
            }
            htmlFor="report-setup-business"
          >
            Doanh nghiệp
          </ReportSetupFieldLabel>
          <div className="relative">
            <ReportSetupLeadingIcon>
              <Building2 aria-hidden="true" className="size-4" />
            </ReportSetupLeadingIcon>
            {businessLocked ? (
              <div
                aria-readonly="true"
                className={cn(
                  REPORT_SETUP_FIELD_CLASS,
                  'flex items-center pr-10 text-left',
                )}
                id="report-setup-business"
                role="textbox"
              >
                <span className="truncate">
                  {lockedBusiness
                    ? formatBusinessLabel(lockedBusiness)
                    : 'Không tìm thấy doanh nghiệp'}
                </span>
                <Lock
                  aria-hidden="true"
                  className="absolute right-3.5 size-3.5 text-[#6d7a72]"
                />
              </div>
            ) : (
              <Select onValueChange={setBusinessId} value={businessId}>
                <SelectTrigger
                  className={REPORT_SETUP_FIELD_CLASS}
                  id="report-setup-business"
                >
                  <SelectValue placeholder="Chọn doanh nghiệp" />
                </SelectTrigger>
                <SelectContent>
                  {businesses.map((business) => (
                    <SelectItem key={business.id} value={String(business.id)}>
                      {formatBusinessLabel(business)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          {!businessLocked && businesses.length === 0 ? (
            <p className="text-xs text-[#ba1a1a]">
              Chưa có doanh nghiệp nào để lập báo cáo.
            </p>
          ) : null}
        </div>

        <div className="mt-2 flex flex-col gap-1.5">
          <ReportSetupFieldLabel htmlFor="report-setup-period">
            Kỳ Báo cáo
          </ReportSetupFieldLabel>
          <div className="relative">
            <ReportSetupLeadingIcon>
              <CalendarDays aria-hidden="true" className="size-4" />
            </ReportSetupLeadingIcon>
            <Select onValueChange={setPeriodId} value={periodId}>
              <SelectTrigger
                className={REPORT_SETUP_FIELD_CLASS}
                id="report-setup-period"
              >
                <SelectValue placeholder="Chọn kỳ báo cáo" />
              </SelectTrigger>
              <SelectContent>
                {periods.map((period) => (
                  <SelectItem
                    disabled={period.status !== 'open'}
                    key={period.id}
                    value={period.id}
                  >
                    {`${period.name} (${REPORTING_PERIOD_STATUS_LABELS[period.status]})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedPeriod ? (
            <p className="flex items-center gap-1 pt-0.5 text-xs leading-[18px] text-[#6d7a72]">
              <Clock aria-hidden="true" className="size-3" />
              {formatReportingPeriodDeadline(selectedPeriod, new Date(now))}
            </p>
          ) : null}
        </div>

        <ReportSetupActions
          backHref={backHref}
          disabled={!canSubmit || isPending}
          pending={isPending}
        />
      </form>
    </ReportSetupCard>
  );
}
