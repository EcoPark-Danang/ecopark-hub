import { z } from 'zod';

import { sessionUserSchema } from '@/types/session';

export const profileUserSchema = sessionUserSchema.extend({
  phone: z.string().nullable(),
  businessName: z.string().nullable(),
  zoneName: z.string().nullable(),
});

export const profileResultSchema = z.object({ user: profileUserSchema });

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên quá ngắn.'),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ.')
    .or(z.literal('')),
});

export const profileUpdateRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên quá ngắn.'),
  phone: z
    .string()
    .regex(/^0\d{9,10}$/, 'Số điện thoại không hợp lệ.')
    .nullable(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại.'),
    newPassword: z.string().min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự.'),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  });

export type ProfileUser = z.infer<typeof profileUserSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
