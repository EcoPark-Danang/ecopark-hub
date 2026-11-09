import { z } from 'zod';

import {
  BUSINESS_FIELD_LIMITS,
  BUSINESS_OPERATING_STATUSES,
  BUSINESS_TAX_CODE_PATTERN,
} from '../businesses.constants.js';

export const createBusinessSchema: z.ZodType<{
  name: string;
  taxCode: string;
  email: string;
  phone: string;
  address: string;
  zoneId: number;
  operatingStatus: (typeof BUSINESS_OPERATING_STATUSES)[number];
  isFdi?: boolean | undefined;
  reportCycleTypeId?: number | undefined;
}> = z.object({
  name: z
    .string()
    .trim()
    .min(BUSINESS_FIELD_LIMITS.nameMinLength)
    .max(BUSINESS_FIELD_LIMITS.nameMaxLength),
  taxCode: z
    .string()
    .trim()
    .regex(BUSINESS_TAX_CODE_PATTERN)
    .max(BUSINESS_FIELD_LIMITS.taxCodeMaxLength),
  email: z.email().max(BUSINESS_FIELD_LIMITS.emailMaxLength),
  phone: z
    .string()
    .trim()
    .min(BUSINESS_FIELD_LIMITS.phoneMinLength)
    .max(BUSINESS_FIELD_LIMITS.phoneMaxLength),
  address: z
    .string()
    .trim()
    .min(BUSINESS_FIELD_LIMITS.addressMinLength)
    .max(BUSINESS_FIELD_LIMITS.addressMaxLength),
  zoneId: z.number().int().positive(),
  operatingStatus: z.enum(BUSINESS_OPERATING_STATUSES),
  isFdi: z.boolean().optional(),
  reportCycleTypeId: z.number().int().positive().optional(),
});

export type CreateBusinessDto = z.infer<typeof createBusinessSchema>;
