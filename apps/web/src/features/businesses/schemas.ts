import { z } from 'zod';

import {
  BUSINESS_BULK_INVITATION_LIMITS,
  BUSINESS_FIELD_LIMITS,
} from './constants';
import { BUSINESS_MESSAGES } from './messages';

export const businessOperatingStatusSchema = z.enum([
  'active',
  'temporarily_closed',
  'closed',
]);

export const businessInvitationStatusSchema = z.enum([
  'uninvited',
  'invited',
  'expired',
  'active',
  'onboarded',
  'disabled',
]);

export const businessSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  taxCode: z.string().min(1),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  zoneId: z.number().int().positive(),
  zoneName: z.string().min(1),
  operatingStatus: businessOperatingStatusSchema,
  isFdi: z.boolean(),
  reportCycleTypeId: z.number().int().nullable().optional(),
  reportCycleLockedYear: z.number().int().nullable().optional(),
  invitationStatus: businessInvitationStatusSchema,
  invitedAt: z.string().nullable().optional(),
  onboardedAt: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const businessListResponseSchema = z.object({
  items: z.array(businessSchema),
  total: z.number().int().nonnegative(),
  stats: z.object({
    total: z.number().int().nonnegative(),
    uninvited: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    activated: z.number().int().nonnegative(),
    disabled: z.number().int().nonnegative(),
  }),
});

export const createBusinessInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      BUSINESS_FIELD_LIMITS.nameMinLength,
      BUSINESS_MESSAGES.validation.nameTooShort,
    ),
  taxCode: z
    .string()
    .trim()
    .regex(/^\d{10}(-\d{3})?$/, BUSINESS_MESSAGES.validation.taxCodeInvalid),
  email: z.email(BUSINESS_MESSAGES.validation.emailInvalid).trim(),
  phone: z
    .string()
    .trim()
    .min(
      BUSINESS_FIELD_LIMITS.phoneMinLength,
      BUSINESS_MESSAGES.validation.phoneTooShort,
    ),
  address: z
    .string()
    .trim()
    .min(
      BUSINESS_FIELD_LIMITS.addressMinLength,
      BUSINESS_MESSAGES.validation.addressTooShort,
    ),
  zoneId: z.coerce
    .number()
    .int()
    .positive(BUSINESS_MESSAGES.validation.zoneRequired),
  operatingStatus: businessOperatingStatusSchema,
  isFdi: z.boolean().default(false),
  reportCycleTypeId: z.coerce.number().int().positive().optional(),
});

export type CreateBusinessInput = z.infer<typeof createBusinessInputSchema>;

export const updateBusinessInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(
        BUSINESS_FIELD_LIMITS.nameMinLength,
        BUSINESS_MESSAGES.validation.nameTooShort,
      ),
    email: z
      .email(BUSINESS_MESSAGES.validation.emailInvalid)
      .nullable()
      .optional(),
    phone: z
      .string()
      .trim()
      .min(
        BUSINESS_FIELD_LIMITS.phoneMinLength,
        BUSINESS_MESSAGES.validation.phoneTooShort,
      )
      .nullable()
      .optional(),
    address: z
      .string()
      .trim()
      .min(
        BUSINESS_FIELD_LIMITS.addressMinLength,
        BUSINESS_MESSAGES.validation.addressTooShort,
      )
      .nullable()
      .optional(),
    operatingStatus: businessOperatingStatusSchema,
    isFdi: z.boolean(),
    reportCycleTypeId: z.coerce.number().int().positive().nullable().optional(),
  })
  .partial()
  .refine((input) => Object.keys(input).length > 0, {
    message: BUSINESS_MESSAGES.validation.updateEmpty,
  });

export type UpdateBusinessInput = z.infer<typeof updateBusinessInputSchema>;

export const businessMutationResponseSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  taxCode: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  zoneId: z.number().int(),
  zoneName: z.string().optional(),
  operatingStatus: businessOperatingStatusSchema,
  isFdi: z.boolean(),
  reportCycleTypeId: z.number().int().nullable().optional(),
  reportCycleLockedYear: z.number().int().nullable().optional(),
  invitationStatus: businessInvitationStatusSchema.optional(),
  invitedAt: z.string().nullable().optional(),
  onboardedAt: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const deleteBusinessResponseSchema = z.object({
  id: z.number().int().positive(),
  deletedAt: z.string(),
});

export const createBusinessResponseSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  taxCode: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  zoneId: z.number().int(),
  operatingStatus: businessOperatingStatusSchema,
  isFdi: z.boolean().optional(),
  reportCycleTypeId: z.number().nullable().optional(),
  reportCycleLockedYear: z.number().int().nullable().optional(),
  createdAt: z.string(),
});

export const sendInvitationRequestSchema = z.strictObject({
  email: z.email(BUSINESS_MESSAGES.validation.emailInvalid).optional(),
});

export type SendInvitationRequest = z.infer<typeof sendInvitationRequestSchema>;

export const sendInvitationResponseSchema = z.object({
  status: z.literal('sent'),
  businessId: z.number().int().positive().optional(),
});

export const bulkInvitationRequestSchema = z.object({
  businessIds: z
    .array(z.number().int().positive())
    .min(BUSINESS_BULK_INVITATION_LIMITS.minCount)
    .max(BUSINESS_BULK_INVITATION_LIMITS.maxCount),
});

export const bulkInvitationResponseSchema = z.object({
  total: z.number().int().nonnegative(),
  sentCount: z.number().int().nonnegative(),
  failedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  results: z.array(
    z.object({
      businessId: z.number().int().positive(),
      status: z.enum(['sent', 'failed', 'skipped']),
      reason: z.string().optional(),
    }),
  ),
});
