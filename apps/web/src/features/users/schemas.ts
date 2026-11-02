import { z } from 'zod';

export const userRoleSchema = z.enum([
  'admin',
  'officer',
  'viewer',
  'data_entry',
]);
export const userStatusSchema = z.enum(['invited', 'active', 'disabled']);
export const managedUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.email(),
  fullName: z.string().min(1),
  role: userRoleSchema,
  status: userStatusSchema,
  phone: z.string().nullable(),
  zoneIds: z.array(z.number().int().positive()),
  invitedAt: z.string().nullable(),
  onboardedAt: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  invitationExpired: z.boolean(),
  createdAt: z.string(),
});
export const userListResponseSchema = z.object({
  items: z.array(managedUserSchema),
  total: z.number().int().nonnegative(),
  stats: z.object({
    total: z.number().int().nonnegative(),
    invited: z.number().int().nonnegative(),
    active: z.number().int().nonnegative(),
    disabled: z.number().int().nonnegative(),
  }),
});
export const createUserInputSchema = z.object({
  email: z.email('Email không đúng định dạng.').trim(),
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự.'),
  role: userRoleSchema,
  phone: z.string().trim().min(8, 'Số điện thoại chưa hợp lệ.').optional(),
});
export const createUserResponseSchema = managedUserSchema;
export const updateUserInputSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự.'),
    phone: z.preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? null : value,
      z.string().trim().min(8, 'Số điện thoại chưa hợp lệ.').nullable(),
    ),
    role: z.enum(['officer', 'viewer', 'data_entry']).optional(),
  })
  .strict();
export const updateUserResponseSchema = managedUserSchema;
export const userInvitationResponseSchema = z.object({
  status: z.literal('sent'),
  userId: z.number().int().positive(),
});
export type CreateUserInput = z.infer<typeof createUserInputSchema>;
export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;
