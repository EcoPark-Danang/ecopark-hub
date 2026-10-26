import { describe, expect, it } from 'vitest';

import {
  cursorPaginationQuerySchema,
  offsetPaginationQuerySchema,
} from './pagination-query.dto.js';
import {
  buildCursorPaginationMeta,
  buildOffsetPaginationMeta,
} from './pagination.helpers.js';

describe('offsetPaginationQuerySchema', () => {
  it('applies page and limit defaults', () => {
    expect(offsetPaginationQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 20,
    });
  });

  it('rejects a limit above the maximum', () => {
    expect(() => offsetPaginationQuerySchema.parse({ limit: 101 })).toThrow();
  });
});

describe('cursorPaginationQuerySchema', () => {
  it('applies the limit default and leaves the cursor undefined', () => {
    expect(cursorPaginationQuerySchema.parse({})).toEqual({ limit: 20 });
  });
});

describe('buildOffsetPaginationMeta', () => {
  it('builds metadata for a middle page', () => {
    expect(buildOffsetPaginationMeta(120, { page: 2, limit: 20 })).toEqual({
      type: 'offset',
      page: 2,
      limit: 20,
      total: 120,
      totalPages: 6,
    });
  });

  it('returns zero pages when there are no records', () => {
    expect(buildOffsetPaginationMeta(0, { page: 1, limit: 20 })).toEqual({
      type: 'offset',
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });
});

describe('buildCursorPaginationMeta', () => {
  it('reports a next page when a cursor exists', () => {
    expect(buildCursorPaginationMeta({ nextCursor: 'abc', limit: 20 })).toEqual(
      {
        type: 'cursor',
        limit: 20,
        nextCursor: 'abc',
        hasNext: true,
      },
    );
  });

  it('reports the end of the list when the cursor is null', () => {
    expect(buildCursorPaginationMeta({ nextCursor: null, limit: 20 })).toEqual({
      type: 'cursor',
      limit: 20,
      nextCursor: null,
      hasNext: false,
    });
  });
});
