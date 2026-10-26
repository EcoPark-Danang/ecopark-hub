import type {
  CursorPaginationMeta,
  OffsetPaginationMeta,
} from './pagination-meta.js';

export function buildOffsetPaginationMeta(
  total: number,
  { page, limit }: { page: number; limit: number },
): OffsetPaginationMeta {
  return {
    type: 'offset',
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export function buildCursorPaginationMeta({
  nextCursor,
  limit,
}: {
  nextCursor: string | null;
  limit: number;
}): CursorPaginationMeta {
  return {
    type: 'cursor',
    limit,
    nextCursor,
    hasNext: nextCursor !== null,
  };
}
