import { z } from 'zod';

const operatingStatusSchema = z.enum([
  'active',
  'temporarily_closed',
  'closed',
]);

const reportCycleTypeSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
});

export const businessPortalSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  taxCode: z.string().min(1),
  email: z.email(),
  phone: z.string().min(1),
  address: z.string().min(1),
  operatingStatus: operatingStatusSchema,
  isFdi: z.boolean(),
  reportCycleTypeId: z.number().int().positive().nullable(),
  reportCycleLockedYear: z.number().int().nullable().default(null),
  zone: z.object({
    id: z.number().int().positive(),
    name: z.string().min(1),
  }),
  reportCycleType: reportCycleTypeSchema.nullable(),
  reportCycleTypes: z.array(reportCycleTypeSchema),
  onboardedAt: z.coerce.date().nullable(),
});

export const businessOnboardingRequestSchema = z
  .object({
    name: z.string().trim().min(2, 'Tên doanh nghiệp quá ngắn.'),
    email: z.email('Email không hợp lệ.'),
    phone: z
      .string()
      .trim()
      .regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ.'),
    address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ.'),
    operatingStatus: operatingStatusSchema,
    isFdi: z.boolean(),
    reportCycleTypeId: z.number().int().positive().nullable(),
  })
  .strict();

export const businessOnboardingFormSchema = z.object({
  name: z.string().trim().min(2, 'Tên doanh nghiệp quá ngắn.'),
  email: z.email('Email không hợp lệ.'),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ.'),
  address: z.string().trim().min(1, 'Vui lòng nhập địa chỉ.'),
  operatingStatus: operatingStatusSchema,
  isFdi: z.boolean(),
  reportCycleTypeId: z.string(),
});

export type BusinessPortal = z.infer<typeof businessPortalSchema>;
export type BusinessOnboardingRequest = z.infer<
  typeof businessOnboardingRequestSchema
>;
export type BusinessOnboardingFormInput = z.infer<
  typeof businessOnboardingFormSchema
>;
