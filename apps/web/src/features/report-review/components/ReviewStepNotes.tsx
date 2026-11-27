'use client';

import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import type { ReviewStepNote } from '../types';
import { formatReviewShortDateTime } from '../utils/format';

export const REVIEW_NOTE_MAX_LENGTH = 500;

export function ReviewStepNotes({
  notes,
  onAdd,
  onRemove,
  readOnly = false,
}: {
  notes: readonly ReviewStepNote[];
  onAdd: (content: string) => void;
  onRemove: (noteId: string) => void;
  /** Shows saved notes only, for a report that was already reviewed. */
  readOnly?: boolean;
}) {
  const [draft, setDraft] = useState('');
  const trimmed = draft.trim();

  if (readOnly && notes.length === 0) {
    return null;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!trimmed) {
      return;
    }

    onAdd(trimmed);
    setDraft('');
  }

  return (
    <section
      aria-labelledby="review-step-notes-title"
      className="flex flex-col gap-2.5 rounded-md border border-slate-200 bg-white px-4 pb-4 pt-5"
    >
      <h3
        className="text-xs font-semibold leading-4 text-slate-700"
        id="review-step-notes-title"
      >
        Ghi chú cho bước này
        {readOnly ? null : (
          <>
            {' '}
            <span className="font-normal text-slate-400">(không bắt buộc)</span>
          </>
        )}
      </h3>

      {notes.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {notes.map((note) => (
            <li
              className="flex items-center justify-between gap-3 rounded-[4px] border border-slate-100 bg-slate-50 px-3 py-2"
              key={note.id}
            >
              <span className="flex min-w-0 items-center gap-2 text-xs leading-4 text-slate-700">
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rounded-full bg-emerald-600"
                />
                <span className="min-w-0 break-words">{note.content}</span>
              </span>
              <span className="flex shrink-0 items-center gap-3 text-[11px] leading-4">
                {note.createdAt ? (
                  <time className="text-slate-400" dateTime={note.createdAt}>
                    {formatReviewShortDateTime(note.createdAt)}
                  </time>
                ) : null}
                {readOnly ? null : (
                  <button
                    aria-label={`Xóa ghi chú: ${note.content}`}
                    className="font-medium text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-600"
                    onClick={() => onRemove(note.id)}
                    type="button"
                  >
                    Xóa
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {readOnly ? null : (
        <form className="flex gap-2 pt-0.5" onSubmit={handleSubmit}>
          <Input
            aria-label="Nội dung ghi chú cho bước này"
            className="h-[30px] rounded-[4px] border-slate-300 bg-white px-3 py-1.5 text-xs shadow-none placeholder:text-slate-400 md:text-xs"
            maxLength={REVIEW_NOTE_MAX_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="VD: Đề nghị bổ sung chứng từ chuyển giao CTNH gần nhất"
            value={draft}
          />
          <Button
            className="h-[30px] rounded-[4px] border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 shadow-none hover:bg-slate-50"
            disabled={!trimmed}
            type="submit"
            variant="outline"
          >
            Thêm ghi chú
          </Button>
        </form>
      )}
    </section>
  );
}
