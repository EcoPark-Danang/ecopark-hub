'use client';

import { type ReactNode, useState } from 'react';

import { useRouter, useSelectedLayoutSegment } from 'next/navigation';

import { toast } from 'sonner';

import {
  ERROR_CODES,
  type ErrorCode,
  type ReportStepKey,
} from '@ecopark-hub/api-contract';

import { toUserError } from '@/lib/api/error-presentation';
import { ApiError } from '@/lib/api/errors';

import { submitReportReview } from '../api/report-review.api';
import { getReviewAccess } from '../config/review-access';
import { REVIEW_STEPS, findReviewStepBySegment } from '../config/review-steps';
import type {
  ReportReviewDetail,
  ReviewConclusionDraft,
  ReviewStepNote,
} from '../types';
import { formatReviewDate } from '../utils/format';
import { ReportReviewProvider } from './ReportReviewContext';
import { ReportReviewFooter } from './ReportReviewFooter';
import { ReportReviewHeader } from './ReportReviewHeader';
import { ReportReviewStepper } from './ReportReviewStepper';
import { ReviewConclusionDrawer } from './ReviewConclusionDrawer';
import { ReviewStepNotes } from './ReviewStepNotes';

type StepNotes = Partial<Record<ReportStepKey, ReviewStepNote[]>>;

const STALE_REVIEW_ERROR_CODES = new Set<ErrorCode>([
  ERROR_CODES.REPORT_EDIT_CONFLICT,
  ERROR_CODES.REPORT_STATUS_INVALID,
]);

function countNotes(notes: StepNotes) {
  const counts: Partial<Record<ReportStepKey, number>> = {};
  let total = 0;

  for (const step of REVIEW_STEPS) {
    const count = notes[step.key]?.length ?? 0;

    if (count > 0) {
      counts[step.key] = count;
      total += count;
    }
  }

  return { counts, total };
}

export function ReportReviewShell({
  detail,
  children,
}: {
  detail: ReportReviewDetail;
  children: ReactNode;
}) {
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const currentStep = findReviewStepBySegment(segment);
  const stepIndex = currentStep
    ? REVIEW_STEPS.findIndex((step) => step.key === currentStep.key)
    : -1;

  const [syncedDetailKey, setSyncedDetailKey] = useState(
    `${detail.id}:${detail.version}:${detail.status}`,
  );
  const [currentDetail, setCurrentDetail] = useState(detail);
  const [trackedStep, setTrackedStep] = useState<ReportStepKey | null>(
    currentStep?.key ?? null,
  );
  const [visitedSteps, setVisitedSteps] = useState<ReadonlySet<ReportStepKey>>(
    () => new Set(currentStep ? [currentStep.key] : []),
  );
  const [notes, setNotes] = useState<StepNotes>(detail.stepNotes);
  const [conclusionOpen, setConclusionOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const incomingDetailKey = `${detail.id}:${detail.version}:${detail.status}`;
  if (incomingDetailKey !== syncedDetailKey) {
    setSyncedDetailKey(incomingDetailKey);
    setCurrentDetail(detail);
    setNotes(detail.stepNotes);
    setCommentError(null);
  }

  if (currentStep && currentStep.key !== trackedStep) {
    setTrackedStep(currentStep.key);
    setVisitedSteps((previous) => new Set(previous).add(currentStep.key));
  }

  const canReview = getReviewAccess(currentDetail.status) === 'review';
  const noteSummary = countNotes(notes);
  const currentNotes = currentStep ? (notes[currentStep.key] ?? []) : [];
  const stepUpdatedAt = currentStep
    ? currentDetail.stepUpdatedAt[currentStep.key]
    : undefined;

  function addNote(content: string) {
    if (!currentStep) {
      return;
    }

    const note: ReviewStepNote = {
      id: crypto.randomUUID(),
      content,
      createdAt: new Date().toISOString(),
    };

    setNotes((previous) => ({
      ...previous,
      [currentStep.key]: [...(previous[currentStep.key] ?? []), note],
    }));
  }

  function removeNote(noteId: string) {
    if (!currentStep) {
      return;
    }

    setNotes((previous) => ({
      ...previous,
      [currentStep.key]: (previous[currentStep.key] ?? []).filter(
        (note) => note.id !== noteId,
      ),
    }));
  }

  function handleSubmitError(error: unknown) {
    const userError = toUserError(error, 'form');

    if (!(error instanceof ApiError)) {
      toast.error(userError.message);
      return;
    }

    if (STALE_REVIEW_ERROR_CODES.has(error.code)) {
      setConclusionOpen(false);
      toast.error(`${userError.message} Đang tải lại dữ liệu mới nhất.`);
      router.refresh();
      return;
    }

    if (error.code === ERROR_CODES.VALIDATION_ERROR) {
      const commentIssue = userError.fieldIssues.find(
        (issue) => issue.path === 'comment',
      );

      if (commentIssue) {
        setCommentError(commentIssue.message);
        return;
      }
    }

    toast.error(userError.message);
  }

  async function submitConclusion(draft: ReviewConclusionDraft) {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setCommentError(null);

    try {
      const updated = await submitReportReview({
        reportId: currentDetail.id,
        version: currentDetail.version,
        decision: draft.decision,
        comment: draft.comment,
      });

      setCurrentDetail(updated);
      setNotes(updated.stepNotes);
      setConclusionOpen(false);
      toast.success(
        draft.decision === 'approved'
          ? 'Đã phê duyệt báo cáo.'
          : 'Đã gửi yêu cầu bổ sung cho doanh nghiệp.',
      );
      router.refresh();
    } catch (error) {
      handleSubmitError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ReportReviewProvider value={currentDetail}>
      <div className="report-form-shell report-review-shell -m-4 flex min-h-[calc(100svh-4rem)] flex-col text-slate-800 antialiased sm:-m-6 lg:-m-8">
        <ReportReviewHeader
          detail={currentDetail}
          onExportPdf={() =>
            toast.info('Chức năng xuất PDF báo cáo đang được phát triển.')
          }
          onOpenHistory={() =>
            toast.info('Lịch sử nộp & thẩm định đang được phát triển.')
          }
        />
        <ReportReviewStepper
          currentStep={currentStep?.key ?? null}
          reportId={currentDetail.id}
          visitedSteps={visitedSteps}
        />

        <div className="mx-auto w-full max-w-[1720px] flex-1 p-4 sm:p-6">
          {currentStep ? (
            <article className="flex flex-col gap-6 rounded-md border border-slate-200 bg-white p-4 sm:p-7">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <h2 className="flex items-center gap-2.5 text-lg font-bold leading-7 text-slate-900">
                  <span
                    aria-hidden="true"
                    className="h-5 w-1.5 shrink-0 rounded-[2px] bg-emerald-600"
                  />
                  {currentStep.title}
                </h2>
                {stepUpdatedAt ? (
                  <p className="text-xs leading-4 text-slate-500">
                    Cập nhật lần cuối: {formatReviewDate(stepUpdatedAt)}
                  </p>
                ) : null}
              </header>

              {children}

              <ReviewStepNotes
                key={currentStep.key}
                notes={currentNotes}
                onAdd={addNote}
                onRemove={removeNote}
                readOnly={!canReview}
              />
            </article>
          ) : (
            children
          )}
        </div>

        <ReportReviewFooter
          canConclude={canReview}
          noteCount={noteSummary.total}
          onOpenConclusion={() => setConclusionOpen(true)}
          reportId={currentDetail.id}
          stepIndex={stepIndex}
          visitedCount={visitedSteps.size}
        />
        {canReview ? (
          <ReviewConclusionDrawer
            commentError={commentError}
            initialComment={currentDetail.reviewComment}
            isSubmitting={isSubmitting}
            noteCounts={noteSummary.counts}
            notes={notes}
            onClearCommentError={() => setCommentError(null)}
            onOpenChange={setConclusionOpen}
            onSubmit={submitConclusion}
            open={conclusionOpen}
            reportId={currentDetail.id}
          />
        ) : null}
      </div>
    </ReportReviewProvider>
  );
}
