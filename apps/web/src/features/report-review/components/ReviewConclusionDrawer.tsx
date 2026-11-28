'use client';

import { type FormEvent, useId, useState } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight, Loader2, X } from 'lucide-react';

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
} from '../types';
import {
  formatNotesSummary,
  syncCommentWithNotes,
} from '../utils/review-comment';

/** Maximum total comment length accepted by `POST /reports/:reportId/review`. */
export const REVIEW_COMMENT_MAX_LENGTH = 1000;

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
    value: 'rejected',
    title: 'Yêu cầu bổ sung & giải trình',
    description: 'Trả lại doanh nghiệp cập nhật, bổ sung hồ sơ.',
    titleClass: 'text-emerald-800',
  },
];

function StepSummary({
  reportId,
  noteCounts,
  onNavigate,
}: {
  reportId: number;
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
                {notes > 0 ? (
                  <span className="text-xs leading-4 text-slate-500">
                    {notes} ghi chú
                  </span>
                ) : (
                  <span className="text-xs leading-4 text-slate-400">
                    Không có ghi chú
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ReviewConclusionDrawer({
  open,
  onOpenChange,
  reportId,
  initialComment = '',
  notes,
  noteCounts,
  isSubmitting = false,
  commentError = null,
  onClearCommentError,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: number;
  /** Comment saved earlier, without the step notes summary. */
  initialComment?: string;
  notes: ReportReviewDetail['stepNotes'];
  noteCounts: Partial<Record<ReportStepKey, number>>;
  isSubmitting?: boolean;
  commentError?: string | null;
  onClearCommentError?: () => void;
  onSubmit: (draft: ReviewConclusionDraft) => void;
}) {
  const fieldId = useId();
  const [result, setResult] = useState<ReviewConclusionResult | null>(null);
  const [comment, setComment] = useState(initialComment);
  const [syncedSummary, setSyncedSummary] = useState('');
  const summary = formatNotesSummary(notes);

  // Synced during render, as `open` is set by the parent without a callback.
  if (open && summary !== syncedSummary) {
    setSyncedSummary(summary);
    setComment(syncCommentWithNotes(comment, syncedSummary, summary));
  }

  const trimmedComment = comment.trim();
  const isCommentRequired = result === 'rejected';
  const isCommentMissing = isCommentRequired && trimmedComment.length === 0;
  const isCommentTooLong = trimmedComment.length > REVIEW_COMMENT_MAX_LENGTH;
  const canSubmit =
    Boolean(result) && !isSubmitting && !isCommentMissing && !isCommentTooLong;
  const errorText = isCommentTooLong
    ? `Ý kiến thẩm định không được vượt quá ${REVIEW_COMMENT_MAX_LENGTH} ký tự.`
    : commentError;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!result || isSubmitting || isCommentMissing || isCommentTooLong) {
      return;
    }

    onSubmit({ decision: result, comment: trimmedComment });
  }

  return (
    <Sheet
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) {
          onOpenChange(nextOpen);
        }
      }}
      open={open}
    >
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
                className="rounded-[4px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:pointer-events-none disabled:opacity-50"
                disabled={isSubmitting}
              >
                <X aria-hidden="true" className="size-[18px]" />
              </SheetClose>
            </div>
            <SheetDescription className="sr-only">
              Tổng hợp tiến độ rà soát và gửi kết luận thẩm định báo cáo.
            </SheetDescription>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pb-5 pt-4">
              <StepSummary
                noteCounts={noteCounts}
                onNavigate={() => {
                  if (!isSubmitting) {
                    onOpenChange(false);
                  }
                }}
                reportId={reportId}
              />

              <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
                <fieldset
                  className="flex flex-col gap-2"
                  disabled={isSubmitting}
                >
                  <legend className="mb-2 text-xs font-semibold leading-4 text-slate-700">
                    <span aria-hidden="true" className="text-red-500">
                      *{' '}
                    </span>
                    Kết quả thẩm định
                  </legend>
                  {RESULT_OPTIONS.map((option) => (
                    <label
                      className="flex cursor-pointer items-start gap-2.5 rounded-[4px] border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 has-[:checked]:border-[#1677ff] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1677ff]/30"
                      key={option.value}
                    >
                      <input
                        checked={result === option.value}
                        className="peer mt-0.5 size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-slate-300 bg-transparent outline-none checked:border-[#1677ff] checked:bg-[#1677ff] checked:shadow-[inset_0_0_0_3px_white] disabled:cursor-not-allowed"
                        name={`${fieldId}-result`}
                        onChange={() => {
                          setResult(option.value);
                          onClearCommentError?.();
                        }}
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
                    {isCommentRequired ? (
                      <span aria-hidden="true" className="text-red-500">
                        *{' '}
                      </span>
                    ) : null}
                    Ý kiến thẩm định
                  </label>
                  <textarea
                    aria-describedby={
                      errorText ? `${fieldId}-comment-error` : undefined
                    }
                    aria-invalid={errorText ? true : undefined}
                    className={cn(
                      'h-48 w-full shrink-0 resize-y rounded-[4px] border border-slate-300 bg-white p-2.5 text-xs leading-4 text-slate-800 outline-none placeholder:text-slate-400 focus-visible:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
                      errorText &&
                        'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20',
                    )}
                    disabled={isSubmitting}
                    id={`${fieldId}-comment`}
                    maxLength={REVIEW_COMMENT_MAX_LENGTH}
                    onChange={(event) => {
                      setComment(event.target.value);
                      onClearCommentError?.();
                    }}
                    placeholder="Nhập nhận xét chung của kiểm duyệt viên..."
                    required={isCommentRequired}
                    value={comment}
                  />
                  <div className="flex items-center justify-between gap-3 pt-0.5 text-[11px] leading-4 text-slate-500">
                    {errorText ? (
                      <span
                        className="text-red-600"
                        id={`${fieldId}-comment-error`}
                        role="alert"
                      >
                        {errorText}
                      </span>
                    ) : (
                      <span>
                        {isCommentMissing
                          ? 'Bắt buộc nhập ý kiến khi yêu cầu bổ sung.'
                          : 'Ghi chú theo bước được tự động cập nhật khi mở.'}
                      </span>
                    )}
                    <span
                      aria-live="polite"
                      className={cn(
                        'shrink-0',
                        isCommentTooLong && 'font-medium text-red-600',
                      )}
                    >
                      {comment.length}/{REVIEW_COMMENT_MAX_LENGTH}
                    </span>
                  </div>
                </div>

                <Button
                  className="h-10 w-full gap-2 rounded-[4px] bg-emerald-600 text-sm font-semibold text-white shadow-[0_1px_3px_0_rgb(0_0_0/0.1),0_1px_2px_-1px_rgb(0_0_0/0.1)] hover:bg-emerald-700"
                  disabled={!canSubmit}
                  type="submit"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                      Đang gửi kết luận...
                    </>
                  ) : (
                    <>
                      Gửi kết luận
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
