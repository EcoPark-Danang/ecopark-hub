'use client';

import { useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { toUserError } from '@/lib/api/error-presentation';
import { ApiError } from '@/lib/api/errors';

import {
  completeReportStep,
  saveReportStepDraft,
} from '../api/report-steps.api';
import { nextReportStep, reportStepHref } from '../report-form-helpers';
import type { ReportDetail } from '../schemas/report-detail';
import type { ReportStepContext } from '../types/report-form';

/** Errors that mean the loaded form is stale; the page reloads the report. */
const REFETCH_ERROR_CODES = new Set([
  'REPORT_EDIT_CONFLICT',
  'STEP_ALREADY_COMPLETED',
]);

type UseReportStepOptions<TValues extends FieldValues> = {
  report: ReportStepContext;
  stepKey: ReportStepKey;
  form: UseFormReturn<TValues>;
  /** Maps the form state to the step payload of contract section 6. */
  toPayload: (values: TValues) => Record<string, unknown>;
  /** Replaces the default "go to the next step" after completion. */
  onCompleted?: (detail: ReportDetail) => void;
};

export function useReportStep<TValues extends FieldValues>({
  report,
  stepKey,
  form,
  toPayload,
  onCompleted,
}: UseReportStepOptions<TValues>) {
  const router = useRouter();
  const [version, setVersion] = useState(report.version);
  const [stepStatus, setStepStatus] = useState(report.stepStatus);
  const [formResetKey, setFormResetKey] = useState(0);
  const [pendingAction, setPendingAction] = useState<
    'draft' | 'complete' | null
  >(null);
  const [isNavigating, startTransition] = useTransition();

  /**
   * Resets react-hook-form values and remounts the form DOM subtree so
   * uncontrolled `register(...)` inputs always sync their DOM values even when
   * React Compiler memoizes field wrapper components.
   */
  function resetForm(values: TValues) {
    form.reset(values);
    setFormResetKey((current) => current + 1);
  }

  function handleError(error: unknown) {
    if (!(error instanceof ApiError)) {
      toast.error(toUserError(error, 'form').message);
      return;
    }

    if (REFETCH_ERROR_CODES.has(error.code)) {
      toast.error(`${error.message} Đang tải lại dữ liệu mới nhất.`);
      router.refresh();
      return;
    }

    const issues = error.details?.issues ?? [];
    if (error.code === 'VALIDATION_ERROR' && issues.length > 0) {
      for (const issue of issues) {
        const path = issue.path.replace(/^data\./, '');
        form.setError(path as Path<TValues>, {
          type: 'server',
          message: issue.message,
        });
      }
      toast.error(
        'Dữ liệu chưa hợp lệ, vui lòng kiểm tra các ô được đánh dấu.',
      );
      return;
    }

    toast.error(toUserError(error, 'form').message);
  }

  async function mutate(action: 'draft' | 'complete', values: TValues) {
    setPendingAction(action);
    const mutation = {
      reportId: report.reportId,
      stepKey,
      version,
      data: toPayload(values),
    };
    try {
      if (action === 'draft') {
        const detail = await saveReportStepDraft(mutation);
        setVersion(detail.version);
        toast.success('Đã lưu nháp.');
        return;
      }

      const detail = await completeReportStep(mutation);
      setVersion(detail.version);
      setStepStatus('completed');
      form.reset(values);
      if (onCompleted) {
        onCompleted(detail);
        return;
      }
      const next = nextReportStep(stepKey);
      if (next) {
        startTransition(() => {
          router.push(reportStepHref(next, report.reportId));
        });
      }
    } catch (error) {
      handleError(error);
    } finally {
      setPendingAction(null);
    }
  }

  return {
    version,
    stepStatus,
    setVersion,
    formResetKey,
    resetForm,
    /** Draft saving skips client validation: drafts may be incomplete. */
    saveDraft: () => void mutate('draft', form.getValues()),
    complete: form.handleSubmit((values) => mutate('complete', values)),
    /** Completed steps are edited only through completion (contract 4.4). */
    canSaveDraft: stepStatus === 'draft',
    isSavingDraft: pendingAction === 'draft',
    isCompleting: pendingAction === 'complete' || isNavigating,
  };
}
