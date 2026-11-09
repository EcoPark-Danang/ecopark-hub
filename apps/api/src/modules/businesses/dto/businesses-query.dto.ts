import { z } from 'zod';

import {
  BUSINESS_INVITATION_FILTERS,
  BUSINESS_QUERY_LIMITS,
} from '../businesses.constants.js';

export const businessesQuerySchema = z.object({
  search: z.string().trim().optional(),
  zoneId: z.coerce.number().int().positive().optional(),
  status: z.enum(BUSINESS_INVITATION_FILTERS).optional(),
  page: z.coerce
    .number()
    .int()
    .min(BUSINESS_QUERY_LIMITS.minPage)
    .default(BUSINESS_QUERY_LIMITS.defaultPage),
  limit: z.coerce
    .number()
    .int()
    .min(BUSINESS_QUERY_LIMITS.minLimit)
    .max(BUSINESS_QUERY_LIMITS.maxLimit)
    .default(BUSINESS_QUERY_LIMITS.defaultLimit),
});

export type BusinessesQueryDto = z.infer<typeof businessesQuerySchema>;
