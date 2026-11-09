import { z } from 'zod';

import {
  BUSINESS_FIELD_LIMITS,
  BUSINESS_OPERATING_STATUSES,
} from '../businesses.constants.js';
import { BUSINESS_MESSAGES } from '../businesses.messages.js';

export const updateBusinessSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(BUSINESS_FIELD_LIMITS.nameMinLength)
      .max(BUSINESS_FIELD_LIMITS.nameMaxLength)
      .optional(),
    email: z
      .email()
      .max(BUSINESS_FIELD_LIMITS.emailMaxLength)
      .nullable()
      .optional(),
    phone: z
      .string()
      .trim()
      .min(BUSINESS_FIELD_LIMITS.phoneMinLength)
      .max(BUSINESS_FIELD_LIMITS.phoneMaxLength)
      .nullable()
      .optional(),
    address: z
      .string()
      .trim()
      .min(BUSINESS_FIELD_LIMITS.addressMinLength)
      .max(BUSINESS_FIELD_LIMITS.addressMaxLength)
      .nullable()
      .optional(),
    operatingStatus: z.enum(BUSINESS_OPERATING_STATUSES).optional(),
    isFdi: z.boolean().optional(),
    reportCycleTypeId: z.number().int().positive().nullable().optional(),
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: BUSINESS_MESSAGES.emptyUpdate,
  });

export type UpdateBusinessDto = z.infer<typeof updateBusinessSchema>;
