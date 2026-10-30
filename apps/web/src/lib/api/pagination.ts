import { z } from 'zod';

import type { OffsetPaginationMeta } from '@/types/pagination';

export const offsetPaginationMetaSchema = z.object({
  type: z.literal('offset'),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export const cursorPaginationMetaSchema = z.object({
  type: z.literal('cursor'),
  limit: z.number().int().positive(),
  nextCursor: z.string().nullable(),
  hasNext: z.boolean(),
});

export const paginationMetaSchema = z.union([
  offsetPaginationMetaSchema,
  cursorPaginationMetaSchema,
]);

export const apiResponseMetaSchema = z
  .object({
    pagination: paginationMetaSchema.optional(),
  })
  .passthrough();

export function buildClientPaginationMeta(
  total: number,
  { page = 1, limit = 20 }: { page?: number; limit?: number },
): OffsetPaginationMeta {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);
  return {
    type: 'offset',
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / safeLimit),
  };
}
