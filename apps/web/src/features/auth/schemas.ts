import { z } from 'zod';

const emailSchema = z.email('Email không hợp lệ.');
const passwordSchema = z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự.');
const phoneSchema = z
  .string()
  .regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ.');

export const loginSchema = z
  .object({
    type: z.enum(['business', 'staff']),
    password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
  })
  .and(
    z.union([
      z.object({
        type: z.literal('business'),
        taxCode: z
          .string()
          .regex(/^\d{10}(-\d{3})?$/, 'Mã số thuế không hợp lệ.'),
      }),
      z.object({ type: z.literal('staff'), email: emailSchema }),
    ]),
  );

const activationRecipientSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('business'),
    name: z.string().min(1),
    taxCode: z.string().min(1),
  }),
  z.object({
    kind: z.literal('staff'),
    name: z.string().min(1),
  }),
]);

const validActivationPreviewSchema = z
  .object({
    status: z.literal('valid'),
    accountType: z.enum(['business', 'staff']),
    maskedEmail: z.string().min(1),
    recipient: activationRecipientSchema,
  })
  .superRefine((preview, context) => {
    if (preview.accountType !== preview.recipient.kind) {
      context.addIssue({
        code: 'custom',
        path: ['recipient', 'kind'],
        message: 'Loại recipient không khớp loại tài khoản.',
      });
    }
  });

export const activationPreviewSchema = z.union([
  validActivationPreviewSchema,
  z.object({ status: z.literal('invalid') }),
]);

export const activationRequestSchema = z
  .object({
    token: z.string().min(40),
    password: passwordSchema,
    confirmPassword: passwordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  });

export const activationPayloadSchema = z.object({
  token: z.string().min(40),
  password: passwordSchema,
});

export const forgotPasswordSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('business'),
    taxCode: z.string().regex(/^\d{10}(-\d{3})?$/, 'Mã số thuế không hợp lệ.'),
  }),
  z.object({ type: z.literal('staff'), email: emailSchema }),
]);

export const resetPasswordFormSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: passwordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  });

const businessBaseSchema = z.object({
  accountType: z.literal('business'),
  companyName: z.string().trim().min(2, 'Tên doanh nghiệp quá ngắn.'),
  taxCode: z
    .string()
    .regex(/^\d{10}(\d{3})?$/, 'Mã số thuế phải có 10 hoặc 13 chữ số.'),
  zoneId: z.string().min(1, 'Chọn khu công nghiệp.'),
  contactName: z.string().trim().min(2, 'Tên người liên hệ quá ngắn.'),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
});

const staffBaseSchema = z.object({
  accountType: z.literal('staff'),
  fullName: z.string().trim().min(2, 'Họ tên quá ngắn.'),
  email: emailSchema,
  phone: phoneSchema,
  requestedRole: z.enum(['officer', 'viewer']),
  zoneId: z.string(),
  password: passwordSchema,
});

export const businessRegisterSchema = businessBaseSchema;

export const staffRegisterSchema = staffBaseSchema.superRefine(
  (data, context) => {
    if (data.requestedRole === 'officer' && data.zoneId.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['zoneId'],
        message: 'Cán bộ quản lý phải thuộc một khu công nghiệp.',
      });
    }
  },
);

export const businessRegisterRequestSchema = businessBaseSchema
  .omit({
    zoneId: true,
  })
  .extend({
    zoneId: z.number().int().positive(),
  });

export const staffRegisterRequestSchema = staffBaseSchema
  .omit({ zoneId: true })
  .extend({
    zoneId: z.number().int().positive().nullable(),
  })
  .superRefine((data, context) => {
    if (data.requestedRole === 'officer' && data.zoneId === null) {
      context.addIssue({
        code: 'custom',
        path: ['zoneId'],
        message: 'Cán bộ quản lý phải thuộc một khu công nghiệp.',
      });
    }
  });

export const registerRequestSchema = z.union([
  businessRegisterRequestSchema,
  staffRegisterRequestSchema,
]);

export const registerStatusSchema = z.object({
  status: z.literal('pending'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ActivationPreview = z.infer<typeof activationPreviewSchema>;
export type ActivationRequestInput = z.infer<typeof activationRequestSchema>;
export type ActivationPayload = Pick<
  ActivationRequestInput,
  'token' | 'password'
>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;
export type BusinessRegisterInput = z.infer<typeof businessRegisterSchema>;
export type StaffRegisterInput = z.infer<typeof staffRegisterSchema>;
export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;
export type RegisterStatus = z.infer<typeof registerStatusSchema>;
