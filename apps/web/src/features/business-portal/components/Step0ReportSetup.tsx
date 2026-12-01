'use client';

import { type FormEvent, useRef, useState, useTransition } from 'react';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import {
  AlertCircle,
  Building2,
  CalendarDays,
  Clock,
  Lock,
} from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toUserError } from '@/lib/api/error-presentation';
import { cn } from '@/lib/utils';

import { createReportDraft, fetchReportSetup } from '../api/report-setup.api';
import {
  describeExistingReport,
  formatReportingPeriodDeadline,
  formatReportingPeriodOption,
  isReportingPeriodSelectable,
} from '../config/reporting-periods';
import { reportStepHref } from '../report-form-helpers';
import type {
  ReportSetupBusiness,
  ReportSetupPeriod,
  ReportSummary,
} from '../schemas/report-setup';
import {
  REPORT_SETUP_FIELD_CLASS,
  ReportSetupActions,
  ReportSetupCard,
  ReportSetupFieldLabel,
  ReportSetupLeadingIcon,
} from './ReportSetupLayout';

export type ReportSetupBusinessOption = ReportSetupBusiness;

export type Step0ReportSetupProps = {
  /** Business accounts are bound to their own company and cannot switch. */
  businessLocked: boolean;
  businesses: readonly ReportSetupBusinessOption[];
  /** Periods of the preselected business; staff load the rest on selection. */
  initialPeriods: readonly ReportSetupPeriod[];
  backHref: Route;
  /** ISO timestamp used to compute the remaining days before the deadline. */
  now: string;
};

type PeriodsState =
  | { status: 'idle' | 'loading'; periods: readonly ReportSetupPeriod[] }
  | { status: 'ready'; periods: readonly ReportSetupPeriod[] }
  | { status: 'error'; periods: readonly ReportSetupPeriod[]; message: string };

function formatBusinessLabel(business: ReportSetupBusinessOption) {
  return `${business.name} (MST: ${business.taxCode})`;
}

function defaultPeriodId(
  periods: readonly ReportSetupPeriod[],
  allowClosed: boolean,
): string {
  const period =
    periods.find(
      (candidate) =>
        candidate.status === 'open' &&
        isReportingPeriodSelectable(candidate, { allowClosed }),
    ) ??
    periods.find((candidate) =>
      isReportingPeriodSelectable(candidate, { allowClosed }),
    );
  return period ? String(period.id) : '';
}

/** Resume where the server says the report stopped; a finished report opens its last step. */
export function reportStartHref(summary: ReportSummary): Route {
  return reportStepHref(summary.currentStep ?? 'emissions', summary.id);
}

export function Step0ReportSetup({
  businessLocked,
  businesses,
  initialPeriods,
  backHref,
  now,
}: Step0ReportSetupProps) {
  const allowClosed = !businessLocked;
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const [isCreating, setIsCreating] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string>(() =>
    businessLocked || businesses.length === 1
      ? String(businesses[0]?.id ?? '')
      : '',
  );
  const [periodsState, setPeriodsState] = useState<PeriodsState>(() => ({
    status: businessId ? 'ready' : 'idle',
    periods: initialPeriods,
  }));
  const [periodId, setPeriodId] = useState<string>(() =>
    defaultPeriodId(initialPeriods, allowClosed),
  );
  // Only the latest business selection may write its periods into state.
  const latestPeriodsRequest = useRef(0);

  const { periods } = periodsState;
  const lockedBusiness = businessLocked ? businesses[0] : undefined;
  const selectedPeriod = periods.find(
    (period) => String(period.id) === periodId,
  );
  const existingReportHint = selectedPeriod?.report
    ? describeExistingReport(selectedPeriod.report)
    : null;
  const isPending = isCreating || isNavigating;
  const canSubmit = Boolean(
    businessId &&
    selectedPeriod &&
    isReportingPeriodSelectable(selectedPeriod, { allowClosed }),
  );

  function handleBusinessChange(value: string) {
    setBusinessId(value);
    setPeriodId('');
    setSubmitError(null);
    setPeriodsState({ status: 'loading', periods: [] });

    const requestId = ++latestPeriodsRequest.current;
    fetchReportSetup(Number(value)).then(
      (setup) => {
        if (requestId !== latestPeriodsRequest.current) return;
        setPeriodsState({ status: 'ready', periods: setup.periods });
        setPeriodId(defaultPeriodId(setup.periods, allowClosed));
      },
      (error: unknown) => {
        if (requestId !== latestPeriodsRequest.current) return;
        setPeriodsState({
          status: 'error',
          periods: [],
          message: toUserError(error, 'query').message,
        });
      },
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || isPending) return;

    setSubmitError(null);
    setIsCreating(true);
    try {
      const summary = await createReportDraft(
        businessLocked
          ? { periodId: Number(periodId) }
          : { businessId: Number(businessId), periodId: Number(periodId) },
      );
      startTransition(() => {
        router.push(reportStartHref(summary));
      });
    } catch (error) {
      setSubmitError(toUserError(error, 'form').message);
    } finally {
      setIsCreating(false);
    }
  }

  const periodPlaceholder =
    periodsState.status === 'loading'
      ? 'Đang tải kỳ báo cáo...'
      : !businessId
        ? 'Chọn doanh nghiệp trước'
        : periods.length === 0
          ? 'Không có kỳ báo cáo khả dụng'
          : 'Chọn kỳ báo cáo';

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
              <Select onValueChange={handleBusinessChange} value={businessId}>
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
            <Select
              disabled={periodsState.status === 'loading' || !businessId}
              onValueChange={(value) => {
                setPeriodId(value);
                setSubmitError(null);
              }}
              value={periodId}
            >
              <SelectTrigger
                aria-busy={periodsState.status === 'loading'}
                className={REPORT_SETUP_FIELD_CLASS}
                id="report-setup-period"
              >
                <SelectValue placeholder={periodPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {periods.map((period) => (
                  <SelectItem
                    disabled={
                      !isReportingPeriodSelectable(period, { allowClosed })
                    }
                    key={period.id}
                    value={String(period.id)}
                  >
                    {formatReportingPeriodOption(period)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {periodsState.status === 'error' ? (
            <p className="text-xs text-[#ba1a1a]" role="alert">
              {periodsState.message}
            </p>
          ) : null}
          {periodsState.status === 'ready' &&
          businessId &&
          periods.length === 0 ? (
            <p className="text-xs text-[#ba1a1a]">
              Doanh nghiệp chưa có kỳ báo cáo khả dụng.
            </p>
          ) : null}
          {selectedPeriod ? (
            <p className="flex items-center gap-1 pt-0.5 text-xs leading-[18px] text-[#6d7a72]">
              <Clock aria-hidden="true" className="size-3" />
              {formatReportingPeriodDeadline(selectedPeriod, new Date(now))}
            </p>
          ) : null}
          {existingReportHint ? (
            <p className="text-xs leading-[18px] text-[#006948]">
              {existingReportHint}
            </p>
          ) : null}
        </div>

        {submitError ? (
          <p
            className="mt-3 flex items-start gap-1.5 rounded-lg border border-[#ffdad6] bg-[#fff8f7] px-3 py-2 text-sm text-[#ba1a1a]"
            role="alert"
          >
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            {submitError}
          </p>
        ) : null}

        <ReportSetupActions
          backHref={backHref}
          disabled={!canSubmit || isPending}
          pending={isPending}
        />
      </form>
    </ReportSetupCard>
  );
}
