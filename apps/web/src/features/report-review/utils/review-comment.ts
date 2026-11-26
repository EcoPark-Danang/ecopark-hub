import { REVIEW_STEPS } from '../config/review-steps';
import type { ReportReviewDetail } from '../types';

/** Separates the step notes from the officer's own comment. */
export const SUMMARY_DIVIDER = '---';

export function formatNotesSummary(
  notes: ReportReviewDetail['stepNotes'],
): string {
  const groups = REVIEW_STEPS.flatMap((step) => {
    const stepNotes = notes[step.key] ?? [];

    if (stepNotes.length === 0) {
      return [];
    }

    const lines = stepNotes.map((note) => `- ${note.content}`);

    return [[`[${step.shortLabel}]`, ...lines].join('\n')];
  });

  return groups.length > 0
    ? `${groups.join('\n\n')}\n\n${SUMMARY_DIVIDER}`
    : '';
}

/**
 * Replaces the previous summary with the next one at the same position.
 * Only lines that were generated are removed, so anything the officer typed or
 * edited survives, even inside the summary.
 */
export function syncCommentWithNotes(
  comment: string,
  previous: string,
  next: string,
): string {
  if (previous === next) {
    return comment;
  }

  const lines = comment.split('\n');
  let insertAt: number | null = null;
  let searchFrom = 0;

  // Blank lines are not matched: they also separate the officer's paragraphs.
  for (const generated of previous.split('\n').filter(Boolean)) {
    const index = lines.indexOf(generated, searchFrom);

    if (index !== -1) {
      lines.splice(index, 1);
      insertAt ??= index;
      searchFrom = index;
    }
  }

  const position = insertAt ?? 0;
  const before = lines.slice(0, position).join('\n').trim();
  const after = lines.slice(position).join('\n').trim();
  const synced = [before, next, after].filter(Boolean).join('\n\n');

  // Leave an empty line to type on when the summary ends the comment.
  return next && !after ? `${synced}\n\n` : synced;
}
