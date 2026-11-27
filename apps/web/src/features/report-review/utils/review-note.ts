import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { REVIEW_STEPS } from '../config/review-steps';
import type { ReportReviewDetail, ReviewStepNote } from '../types';

const STEP_HEADING = /^\[(.+)\]$/u;
const BULLET = /^-\s*(.*)$/u;
/** The `---` line between the step notes and the officer's own comment. */
const DIVIDER = /^-{3,}$/u;

function normalize(label: string) {
  return label.trim().toLocaleLowerCase('vi');
}

function findStepKey(label: string): ReportStepKey | null {
  const wanted = normalize(label);
  const step = REVIEW_STEPS.find(
    ({ key, shortLabel, title }) =>
      normalize(shortLabel) === wanted ||
      normalize(title) === wanted ||
      key === wanted,
  );

  return step?.key ?? null;
}

export type ParsedReviewNote = {
  stepNotes: ReportReviewDetail['stepNotes'];
  /** Free text after the `---` divider. */
  comment: string;
};

/**
 * Reads the stored review comment, the inverse of `formatNotesSummary`:
 *
 * ```
 * [TT chung & Sản xuất]
 * - comment 1
 * - comment 2
 *
 * [Khí thải]
 * - comment 1
 *
 * ---
 * comment chung
 * ```
 *
 * Bullets under an unknown heading are dropped. A comment without any step
 * heading or divider is treated entirely as the officer's own comment.
 */
export function parseReviewNote(reviewNote: string | null): ParsedReviewNote {
  const stepNotes: Partial<Record<ReportStepKey, ReviewStepNote[]>> = {};

  if (!reviewNote?.trim()) {
    return { stepNotes, comment: '' };
  }

  const lines = reviewNote.split(/\r?\n/u);
  const dividerIndex = lines.findIndex((line) => DIVIDER.test(line.trim()));
  const hasHeading = lines.some((line) => STEP_HEADING.test(line.trim()));

  if (dividerIndex === -1 && !hasHeading) {
    return { stepNotes, comment: reviewNote.trim() };
  }

  const noteLines = dividerIndex === -1 ? lines : lines.slice(0, dividerIndex);
  const comment =
    dividerIndex === -1
      ? ''
      : lines
          .slice(dividerIndex + 1)
          .join('\n')
          .trim();
  let current: ReportStepKey | null = null;

  for (const rawLine of noteLines) {
    const line = rawLine.trim();
    const heading = STEP_HEADING.exec(line);

    if (heading) {
      current = findStepKey(heading[1] ?? '');
      continue;
    }

    const content = BULLET.exec(line)?.[1]?.trim();

    if (current && content) {
      const notes = stepNotes[current] ?? [];
      notes.push({
        id: `${current}-${notes.length + 1}`,
        content,
        createdAt: null,
      });
      stepNotes[current] = notes;
    }
  }

  return { stepNotes, comment };
}
