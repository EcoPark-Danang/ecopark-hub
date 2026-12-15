'use client';

import { useState, useTransition } from 'react';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';

import { FastForward, FlaskConical, Send, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { Button } from '@/components/ui/button';
import { toUserError } from '@/lib/api/error-presentation';
import { ApiError } from '@/lib/api/errors';

import { REPORT_HISTORY_HREF, reportStepHref } from '../report-form-helpers';
import type { Step1GeneralProductionValues } from '../schemas/step1-general-production';
import { isReportDevAutofillEnabled } from './report-dev-autofill-config';
import {
  type DevAutofillMode,
  type DevAutofillProgress,
  runDevAutofill,
} from './report-dev-autofill-runner';

export type ReportDevAutofillBarProps = {
  reportId: number;
  stepKey: ReportStepKey;
  version: number;
  disabled?: boolean;
  /** Fills the current step's react-hook-form state locally without calling the API. */
  onFillCurrentStep: () => void;
  /** Keeps hook version in sync when a bulk run updates the report before navigation. */
  onVersionChange?: (nextVersion: number) => void;
  /** Optional current Step 1 values so the business block is preserved when present. */
  getExistingStep1?: () => Partial<Step1GeneralProductionValues>;
};

export function ReportDevAutofillBar({
  reportId,
  stepKey,
  version,
  disabled = false,
  onFillCurrentStep,
  onVersionChange,
  getExistingStep1,
}: ReportDevAutofillBarProps) {
  const router = useRouter();
  const [runningMode, setRunningMode] = useState<DevAutofillMode | null>(null);
  const [progress, setProgress] = useState<DevAutofillProgress | null>(null);
  const [isNavigating, startTransition] = useTransition();

  if (!isReportDevAutofillEnabled()) {
    return null;
  }

  const busy = disabled || runningMode !== null || isNavigating;
  const isFinalStep = stepKey === 'emissions';

  function handleFillCurrentStep() {
    onFillCurrentStep();
    toast.success('Đã điền dữ liệu mẫu cho bước hiện tại.');
  }

  async function handleRunAll(mode: DevAutofillMode) {
    if (busy) return;

    setRunningMode(mode);
    setProgress(null);

    try {
      const existingStep1 = getExistingStep1?.();
      const result = await runDevAutofill({
        reportId,
        currentStep: stepKey,
        version,
        mode,
        ...(existingStep1 ? { existingStep1 } : {}),
        onProgress: setProgress,
        ...(onVersionChange ? { onVersionChange } : {}),
      });

      if (result.submitted) {
        toast.success('Đã tự động điền 6 bước và nộp báo cáo để chờ duyệt.');
        startTransition(() => {
          router.push(REPORT_HISTORY_HREF as Route);
        });
        return;
      }

      toast.success(
        'Đã tự động điền tới Bước 6. Bạn có thể kiểm tra hoặc nộp ngay.',
      );
      startTransition(() => {
        router.push(reportStepHref('emissions', reportId));
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.code === 'REPORT_EDIT_CONFLICT' ||
          error.code === 'STEP_ALREADY_COMPLETED')
      ) {
        toast.error(`${error.message} Đang tải lại dữ liệu mới nhất.`);
        router.refresh();
      } else {
        toast.error(toUserError(error, 'form').message);
      }
    } finally {
      setRunningMode(null);
      setProgress(null);
    }
  }

  function formatProgress(mode: DevAutofillMode, idleLabel: string): string {
    if (runningMode !== mode) return idleLabel;
    if (!progress) return 'Đang xử lý...';
    if (progress.phase === 'submitting') return 'Đang nộp báo cáo...';
    return `Đang điền bước ${progress.stepNumber}/${progress.totalSteps}...`;
  }

  return (
    <aside
      aria-label="Công cụ điền dữ liệu mẫu tạm thời"
      className="flex flex-col gap-3 rounded-lg border border-dashed border-amber-400 bg-amber-50/80 p-3.5 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5 text-xs sm:items-center">
        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-amber-200/80 px-1.5 py-0.5 font-semibold tracking-wide text-amber-900">
          <FlaskConical aria-hidden="true" className="size-3.5" />
          DEV
        </span>
        <p className="leading-relaxed text-amber-900">
          Điền nhanh dữ liệu mẫu ngẫu nhiên (tạm thời để test lưu nháp &amp;
          duyệt báo cáo).
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          className="border-amber-300 bg-white text-amber-950 hover:bg-amber-100"
          disabled={busy}
          onClick={handleFillCurrentStep}
          size="sm"
          type="button"
          variant="outline"
        >
          <Sparkles aria-hidden="true" className="size-3.5" />
          Điền mẫu bước này
        </Button>
        {!isFinalStep ? (
          <Button
            className="border-amber-300 bg-white text-amber-950 hover:bg-amber-100"
            disabled={busy}
            onClick={() => void handleRunAll('to-step-6')}
            size="sm"
            type="button"
            variant="outline"
          >
            <FastForward aria-hidden="true" className="size-3.5" />
            {formatProgress('to-step-6', 'Điền hết → Bước 6')}
          </Button>
        ) : null}
        <Button
          className="bg-amber-600 text-white hover:bg-amber-700"
          disabled={busy}
          onClick={() => void handleRunAll('submit')}
          size="sm"
          type="button"
        >
          <Send aria-hidden="true" className="size-3.5" />
          {formatProgress('submit', 'Điền hết & Nộp luôn')}
        </Button>
      </div>
    </aside>
  );
}
