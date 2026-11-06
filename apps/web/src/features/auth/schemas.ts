import { z } from 'zod';

const emailSchema = z.email('Email không hợp lệ.');
const passwordSchema = z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự.');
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

export type LoginInput = z.infer<typeof loginSchema>;
export type ActivationPreview = z.infer<typeof activationPreviewSchema>;
export type ActivationRequestInput = z.infer<typeof activationRequestSchema>;
export type ActivationPayload = Pick<
  ActivationRequestInput,
  'token' | 'password'
>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;
