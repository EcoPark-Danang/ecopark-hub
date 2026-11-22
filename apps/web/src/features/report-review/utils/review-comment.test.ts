import { describe, expect, it } from 'vitest';

import { formatNotesSummary, syncCommentWithNotes } from './review-comment';

function note(content: string) {
  return { id: content, content, createdAt: '2026-11-14T09:12:00+07:00' };
}

const DIVIDER = '--------------------';

describe('formatNotesSummary', () => {
  it('groups notes under step names, in step order', () => {
    expect(
      formatNotesSummary({
        emissions: [note('Bổ sung kết quả quan trắc')],
        'general-production': [note('Thiếu hoá đơn'), note('Sai công suất')],
        'solid-waste': [],
      }),
    ).toBe(
      [
        '[TT chung & Sản xuất]',
        '- Thiếu hoá đơn',
        '- Sai công suất',
        '',
        '[Khí thải]',
        '- Bổ sung kết quả quan trắc',
        DIVIDER,
      ].join('\n'),
    );
  });

  it('is empty when there are no notes', () => {
    expect(formatNotesSummary({ 'solid-waste': [] })).toBe('');
  });
});

describe('syncCommentWithNotes', () => {
  const first = formatNotesSummary({ 'general-production': [note('A')] });
  const second = formatNotesSummary({
    'general-production': [note('A')],
    emissions: [note('B')],
  });

  it('fills an empty comment and leaves room to type below', () => {
    expect(syncCommentWithNotes('', '', first)).toBe(`${first}\n\n`);
  });

  it('puts the summary above a comment typed before any note existed', () => {
    expect(syncCommentWithNotes('Nhận xét', '', first)).toBe(
      `${first}\n\nNhận xét`,
    );
  });

  it('replaces the summary in place, keeping text around it', () => {
    expect(
      syncCommentWithNotes(`Mở đầu\n\n${first}\n\nKết luận`, first, second),
    ).toBe(`Mở đầu\n\n${second}\n\nKết luận`);
  });

  it('keeps paragraphs typed below the summary', () => {
    expect(
      syncCommentWithNotes(`${second}\n\nĐoạn 1\n\nĐoạn 2`, second, first),
    ).toBe(`${first}\n\nĐoạn 1\n\nĐoạn 2`);
  });

  it('keeps a line the officer edited inside the summary', () => {
    const edited = first.replace('- A', '- A (gấp)');

    expect(syncCommentWithNotes(edited, first, second)).toBe(
      `${second}\n\n- A (gấp)`,
    );
  });

  it('keeps a line the officer inserted inside the summary', () => {
    const edited = first.replace(DIVIDER, `Hạn 7 ngày\n${DIVIDER}`);

    expect(syncCommentWithNotes(edited, first, second)).toBe(
      `${second}\n\nHạn 7 ngày`,
    );
  });

  it('removes only the summary when the last note is deleted', () => {
    expect(syncCommentWithNotes(`${first}\n\nKết luận`, first, '')).toBe(
      'Kết luận',
    );
    expect(syncCommentWithNotes(`${first}\n\n`, first, '')).toBe('');
  });

  it('leaves the comment untouched when the notes did not change', () => {
    expect(syncCommentWithNotes('Đã tự viết lại  ', first, first)).toBe(
      'Đã tự viết lại  ',
    );
  });
});
