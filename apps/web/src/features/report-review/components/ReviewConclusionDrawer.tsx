'use client';

import { type FormEvent, useId, useState } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight, X } from 'lucide-react';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

import { REVIEW_STEPS, getReviewStepHref } from '../config/review-steps';
import type {
  ReportReviewDetail,
  ReviewConclusionDraft,
  ReviewConclusionResult,
  ReviewExceedance,
} from '../types';
import {
  formatNotesSummary,
  syncCommentWithNotes,
} from '../utils/review-comment';

/** Room for the officer's own words, on top of the notes summary. */
export const REVIEW_COMMENT_MAX_LENGTH = 500;

const RESULT_OPTIONS: {
  value: ReviewConclusionResult;
  title: string;
  description: string;
  titleClass: string;
}[] = [
  {
    value: 'approved',
    title: 'Đạt – Hoàn thành',
    description: 'Báo cáo hợp lệ, đủ điều kiện đóng hồ sơ.',
    titleClass: 'text-slate-900',
  },
  {
    value: 'needs_revision',
    title: 'Yêu cầu bổ sung & giải trình',
    description: 'Trả lại doanh nghiệp cập nhật hồ sơ, giải trình vượt ngưỡng.',
    titleClass: 'text-emerald-800',
  },
  {
    value: 'rejected',
    title: 'Không đạt – Có vi phạm',
    description: 'Ghi nhận vi phạm, chuyển xử lý theo quy chế KCN.',
    titleClass: 'text-red-600',
  },
];

function StepSummary({
  reportId,
  exceedanceCounts,
  noteCounts,
  onNavigate,
}: {
  reportId: number;
  exceedanceCounts: Partial<Record<ReportStepKey, number>>;
  noteCounts: Partial<Record<ReportStepKey, number>>;
  onNavigate: () => void;
}) {
  return (
    <section className="flex flex-col gap-2.5 border-b border-slate-100 pb-4">
      <h3 className="text-xs font-semibold leading-4 text-slate-700">
        Tóm tắt tiến độ {REVIEW_STEPS.length} bước:
      </h3>
      <ul className="flex flex-col gap-2">
        {REVIEW_STEPS.map((step, index) => {
          const exceeded = exceedanceCounts[step.key] ?? 0;
          const notes = noteCounts[step.key] ?? 0;

          return (
            <li
              className="flex min-h-4 items-center justify-between gap-3"
              key={step.key}
            >
              <Link
                className="text-xs leading-4 text-emerald-700 hover:underline"
                href={getReviewStepHref(reportId, step)}
                onClick={onNavigate}
              >
                {index + 1}. {step.shortLabel}
              </Link>
              <span className="flex shrink-0 items-center gap-2">
                {exceeded > 0 ? (
                  <span className="rounded-[4px] border border-[#ffccc7] bg-[#fff2f0] px-1.5 py-0.5 text-[11px] font-semibold leading-4 text-[#ff4d4f]">
                    {exceeded} vượt ngưỡng
                  </span>
                ) : null}
                {notes > 0 ? (
                  <span className="text-xs leading-4 text-slate-500">
                    {notes} ghi chú
                  </span>
                ) : exceeded === 0 ? (
                  <span className="text-xs leading-4 text-slate-400">
                    Không có ghi chú
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ExceedanceAlert({
  exceedances,
}: {
  exceedances: readonly ReviewExceedance[];
}) {
  if (exceedances.length === 0) {
    return null;
  }

  return (
    <div
      className="flex items-start gap-2.5 rounded-[4px] border border-amber-200 bg-amber-50/70 p-3"
      role="alert"
    >
      <span aria-hidden="true" className="text-sm leading-5 text-amber-500">
        ⚠️
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-[19.5px] text-amber-900">
          Hệ thống phát hiện{' '}
          <span className="font-bold text-amber-950">
            {exceedances.length} chỉ số
          </span>{' '}
          vượt ngưỡng:
        </p>
        <ul className="flex flex-wrap gap-1">
          {exceedances.map((item) => (
            <li
              className={cn(
                'rounded-[4px] border px-1.5 pb-1 pt-0.5 text-[11px] leading-[17.88px]',
                item.severity === 'critical'
                  ? 'border-red-200 bg-red-50 font-semibold text-red-700'
                  : 'border-amber-300 bg-amber-100 font-medium text-amber-800',
              )}
              key={item.id}
            >
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ReviewConclusionDrawer({
  open,
  onOpenChange,
  reportId,
  exceedances,
  exceedanceCounts,
  notes,
  noteCounts,
  onSubmit,
  onSaveDraft,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: number;
  exceedances: readonly ReviewExceedance[];
  exceedanceCounts: Partial<Record<ReportStepKey, number>>;
  notes: ReportReviewDetail['stepNotes'];
  noteCounts: Partial<Record<ReportStepKey, number>>;
  onSubmit: (draft: ReviewConclusionDraft) => void;
  onSaveDraft: (draft: {
    result: ReviewConclusionResult | null;
    comment: string;
  }) => void;
}) {
  const fieldId = useId();
  const [result, setResult] = useState<ReviewConclusionResult | null>(
    exceedances.length > 0 ? 'needs_revision' : null,
  );
  const [comment, setComment] = useState('');
  const [syncedSummary, setSyncedSummary] = useState('');
  const summary = formatNotesSummary(notes);

  // Synced during render, as `open` is set by the parent without a callback.
  if (open && summary !== syncedSummary) {
    setSyncedSummary(summary);
    setComment(syncCommentWithNotes(comment, syncedSummary, summary));
  }

  // The summary and its blank line must not use up the officer's allowance.
  const summaryLength = summary ? summary.length + 2 : 0;
  const commentLimit = Math.max(
    REVIEW_COMMENT_MAX_LENGTH + summaryLength,
    comment.length,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!result) {
      return;
    }

    onSubmit({ result, comment: comment.trim() });
  }

  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent
        className="w-full gap-0 border-l-0 p-0 shadow-[0_25px_50px_-12px_rgb(0_0_0/0.25)] sm:max-w-[460px]"
        showCloseButton={false}
        side="right"
      >
        <div className="report-form-shell flex h-full min-h-0 flex-col">
          <div className="flex h-full min-h-0 flex-col bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/50 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Image
                  alt=""
                  height={16}
                  src="/icons/review-conclusion-badge.svg"
                  unoptimized
                  width={16}
                />
                <SheetTitle className="text-base font-bold leading-6 text-slate-900">
                  Kết luận thẩm định
                </SheetTitle>
              </div>
              <SheetClose
                aria-label="Đóng"
                className="rounded-[4px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                <X aria-hidden="true" className="size-[18px]" />
              </SheetClose>
            </div>
            <SheetDescription className="sr-only">
              Tổng hợp tiến độ rà soát và gửi kết luận thẩm định báo cáo.
            </SheetDescription>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pb-5 pt-4">
              <StepSummary
                exceedanceCounts={exceedanceCounts}
                noteCounts={noteCounts}
                onNavigate={() => onOpenChange(false)}
                reportId={reportId}
              />
              <ExceedanceAlert exceedances={exceedances} />

              <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-xs font-semibold leading-4 text-slate-700">
                    <span aria-hidden="true" className="text-red-500">
                      *{' '}
                    </span>
                    Kết quả thẩm định
                  </legend>
                  {RESULT_OPTIONS.map((option) => (
                    <label
                      className="flex cursor-pointer items-start gap-2.5 rounded-[4px] border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 has-[:checked]:border-[#1677ff] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1677ff]/30"
                      key={option.value}
                    >
                      <input
                        checked={result === option.value}
                        className="peer mt-0.5 size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-slate-300 bg-transparent outline-none checked:border-[#1677ff] checked:bg-[#1677ff] checked:shadow-[inset_0_0_0_3px_white]"
                        name={`${fieldId}-result`}
                        onChange={() => setResult(option.value)}
                        required
                        type="radio"
                        value={option.value}
                      />
                      <span className="flex flex-col gap-px">
                        <span
                          className={cn(
                            'text-xs font-semibold leading-4',
                            option.titleClass,
                          )}
                        >
                          {option.title}
                        </span>
                        <span className="text-[11px] leading-[15px] text-slate-500 peer-checked:text-slate-600">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </fieldset>

                <div className="flex flex-col gap-1.5 pb-3 pt-2">
                  <label
                    className="text-xs font-semibold leading-4 text-slate-700"
                    htmlFor={`${fieldId}-comment`}
                  >
                    Ý kiến thẩm định
                  </label>
                  <textarea
                    className="h-48 w-full shrink-0 resize-y rounded-[4px] border border-slate-300 bg-white p-2.5 text-xs leading-4 text-slate-800 outline-none placeholder:text-slate-400 focus-visible:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600/20"
                    id={`${fieldId}-comment`}
                    maxLength={commentLimit}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Nhập nhận xét chung của kiểm duyệt viên..."
                    value={comment}
                  />
                  <div className="flex items-center justify-between gap-3 pt-0.5 text-[11px] leading-4 text-slate-500">
                    <span>Ghi chú theo bước được tự động cập nhật khi mở.</span>
                    <span aria-live="polite">
                      {comment.length}/{commentLimit}
                    </span>
                  </div>
                </div>

                <Button
                  className="h-10 w-full gap-2 rounded-[4px] bg-emerald-600 text-sm font-semibold text-white shadow-[0_1px_3px_0_rgb(0_0_0/0.1),0_1px_2px_-1px_rgb(0_0_0/0.1)] hover:bg-emerald-700"
                  disabled={!result}
                  type="submit"
                >
                  Gửi kết luận
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Button>
                <Button
                  className="h-7 w-full text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                  onClick={() => onSaveDraft({ result, comment })}
                  type="button"
                  variant="ghost"
                >
                  Lưu nháp thẩm định
                </Button>
              </form>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
