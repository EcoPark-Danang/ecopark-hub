import { describe, expect, it } from 'vitest';

import { formatNotesSummary } from './review-comment';
import { parseReviewNote } from './review-note';

describe('parseReviewNote', () => {
  it('returns nothing for an empty comment', () => {
    expect(parseReviewNote(null)).toEqual({ stepNotes: {}, comment: '' });
    expect(parseReviewNote('  ')).toEqual({ stepNotes: {}, comment: '' });
  });

  it('splits step notes and the comment after the divider', () => {
    const parsed = parseReviewNote(
      [
        '[TT chung & Sản xuất]',
        '- Bổ sung hoá đơn điện',
        '- Đối chiếu số lao động',
        '',
        '[Khí thải]',
        '- Thiếu kết quả quan trắc',
        '',
        '---',
        'Đề nghị bổ sung trong 7 ngày.',
        '- Ý này không thuộc bước nào',
      ].join('\n'),
    );

    expect(parsed).toEqual({
      stepNotes: {
        'general-production': [
          {
            id: 'general-production-1',
            content: 'Bổ sung hoá đơn điện',
            createdAt: null,
          },
          {
            id: 'general-production-2',
            content: 'Đối chiếu số lao động',
            createdAt: null,
          },
        ],
        emissions: [
          {
            id: 'emissions-1',
            content: 'Thiếu kết quả quan trắc',
            createdAt: null,
          },
        ],
      },
      comment: 'Đề nghị bổ sung trong 7 ngày.\n- Ý này không thuộc bước nào',
    });
  });

  it('accepts the full step title and drops unknown headings', () => {
    expect(
      parseReviewNote(
        '[Quản lý Khí thải]\n- Ghi chú A\n[Bước lạ]\n- Ghi chú B',
      ),
    ).toEqual({
      stepNotes: {
        emissions: [
          { id: 'emissions-1', content: 'Ghi chú A', createdAt: null },
        ],
      },
      comment: '',
    });
  });

  it('treats a comment without headings or divider as free text', () => {
    expect(parseReviewNote('Báo cáo đạt yêu cầu.')).toEqual({
      stepNotes: {},
      comment: 'Báo cáo đạt yêu cầu.',
    });
  });

  it('reads back what formatNotesSummary writes', () => {
    const summary = formatNotesSummary({
      'wastewater-reuse': [
        { id: 'a', content: 'Bổ sung hồ sơ quan trắc', createdAt: null },
      ],
    });

    expect(parseReviewNote(`${summary}\nNhận xét chung`)).toEqual({
      stepNotes: {
        'wastewater-reuse': [
          {
            id: 'wastewater-reuse-1',
            content: 'Bổ sung hồ sơ quan trắc',
            createdAt: null,
          },
        ],
      },
      comment: 'Nhận xét chung',
    });
  });
});
