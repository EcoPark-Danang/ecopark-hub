'use client';

import { type ReactNode, useState } from 'react';

import { useSelectedLayoutSegment } from 'next/navigation';

import { toast } from 'sonner';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { REVIEW_STEPS, findReviewStepBySegment } from '../config/review-steps';
import type {
  ReportReviewDetail,
  ReviewConclusionDraft,
  ReviewStepNote,
} from '../types';
import { formatReviewDate } from '../utils/format';
import { ReportReviewFooter } from './ReportReviewFooter';
import { ReportReviewHeader } from './ReportReviewHeader';
import { ReportReviewStepper } from './ReportReviewStepper';
import { ReviewConclusionDrawer } from './ReviewConclusionDrawer';
import { ReviewStepNotes } from './ReviewStepNotes';

type StepNotes = Partial<Record<ReportStepKey, ReviewStepNote[]>>;

function countByStep(
  entries: readonly { stepKey: ReportStepKey }[],
): Partial<Record<ReportStepKey, number>> {
  const counts: Partial<Record<ReportStepKey, number>> = {};

  for (const entry of entries) {
    counts[entry.stepKey] = (counts[entry.stepKey] ?? 0) + 1;
  }

  return counts;
}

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
  const segment = useSelectedLayoutSegment();
  const currentStep = findReviewStepBySegment(segment);
  const stepIndex = currentStep
    ? REVIEW_STEPS.findIndex((step) => step.key === currentStep.key)
    : -1;

  const [trackedStep, setTrackedStep] = useState<ReportStepKey | null>(
    currentStep?.key ?? null,
  );
  const [visitedSteps, setVisitedSteps] = useState<ReadonlySet<ReportStepKey>>(
    () => new Set(currentStep ? [currentStep.key] : []),
  );
  const [notes, setNotes] = useState<StepNotes>(detail.stepNotes);
  const [conclusionOpen, setConclusionOpen] = useState(false);

  if (currentStep && currentStep.key !== trackedStep) {
    setTrackedStep(currentStep.key);
    setVisitedSteps((previous) => new Set(previous).add(currentStep.key));
  }

  const exceedanceCounts = countByStep(detail.exceedances);
  const noteSummary = countNotes(notes);
  const currentNotes = currentStep ? (notes[currentStep.key] ?? []) : [];
  const stepUpdatedAt = currentStep
    ? detail.stepUpdatedAt[currentStep.key]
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

  function submitConclusion(draft: ReviewConclusionDraft) {
    // TODO: call the review conclusion endpoint once it is available.
    void draft;
    toast.info('Chức năng gửi kết luận sẽ được kết nối API thẩm định.');
  }

  function saveConclusionDraft() {
    toast.info('Chức năng lưu nháp thẩm định đang được phát triển.');
  }

  return (
    <div className="report-form-shell report-review-shell -m-4 flex min-h-[calc(100svh-4rem)] flex-col text-slate-800 antialiased sm:-m-6 lg:-m-8">
      <ReportReviewHeader
        detail={detail}
        onExportPdf={() =>
          toast.info('Chức năng xuất PDF báo cáo đang được phát triển.')
        }
        onOpenHistory={() =>
          toast.info('Lịch sử nộp & thẩm định đang được phát triển.')
        }
      />
      <ReportReviewStepper
        currentStep={currentStep?.key ?? null}
        exceedanceCounts={exceedanceCounts}
        reportId={detail.id}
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
            />
          </article>
        ) : (
          children
        )}
      </div>

      <ReportReviewFooter
        exceedanceCount={detail.exceedances.length}
        noteCount={noteSummary.total}
        onOpenConclusion={() => setConclusionOpen(true)}
        reportId={detail.id}
        stepIndex={stepIndex}
        visitedCount={visitedSteps.size}
      />
      <ReviewConclusionDrawer
        exceedanceCounts={exceedanceCounts}
        exceedances={detail.exceedances}
        noteCounts={noteSummary.counts}
        notes={notes}
        onOpenChange={setConclusionOpen}
        onSaveDraft={saveConclusionDraft}
        onSubmit={submitConclusion}
        open={conclusionOpen}
        reportId={detail.id}
      />
    </div>
  );
}
