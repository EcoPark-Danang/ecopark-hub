import { z } from 'zod';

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
    invited: z.number().int().nonnegative(),
    active: z.number().int().nonnegative(),
  }),
});

export const createBusinessInputSchema = z.object({
  name: z.string().trim().min(2, 'Tên doanh nghiệp phải có ít nhất 2 ký tự.'),
  taxCode: z
    .string()
    .trim()
    .regex(
      /^\d{10}(-\d{3})?$/,
      'Mã số thuế phải gồm 10 chữ số (hoặc 10 chữ số kèm hậu tố -XXX).',
    ),
  email: z.email('Email không đúng định dạng.').trim(),
  phone: z.string().trim().min(8, 'Số điện thoại phải có ít nhất 8 chữ số.'),
  address: z.string().trim().min(3, 'Vui lòng nhập địa chỉ cơ sở sản xuất.'),
  zoneId: z.coerce.number().int().positive('Vui lòng chọn Khu công nghiệp.'),
  operatingStatus: businessOperatingStatusSchema,
  isFdi: z.boolean().default(false),
  reportCycleTypeId: z.coerce.number().int().positive().optional(),
});

export type CreateBusinessInput = z.infer<typeof createBusinessInputSchema>;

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
  createdAt: z.string().or(z.date()),
});

export const sendInvitationResponseSchema = z.object({
  status: z.literal('sent'),
  businessId: z.number().int().positive().optional(),
});

export const bulkInvitationRequestSchema = z.object({
  businessIds: z.array(z.number().int().positive()).min(1).max(100),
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
