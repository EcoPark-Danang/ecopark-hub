import { z } from 'zod';

const emailSchema = z.email('Email không hợp lệ.');
const passwordSchema = z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự.');
const phoneSchema = z
  .string()
  .regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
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
export type BusinessRegisterInput = z.infer<typeof businessRegisterSchema>;
export type StaffRegisterInput = z.infer<typeof staffRegisterSchema>;
export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;
export type RegisterStatus = z.infer<typeof registerStatusSchema>;
