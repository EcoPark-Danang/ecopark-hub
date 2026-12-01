import { z } from 'zod';

const businessOperatingStatusSchema = z.enum([
  'active',
  'temporarily_closed',
  'closed',
]);

export const businessAccountStatusSchema = z.enum([
  'uninvited',
  'invited',
  'expired',
  'active',
  'onboarded',
  'disabled',
]);

export const businessOverviewAccountSchema = z.strictObject({
  status: businessAccountStatusSchema,
  invitedAt: z.iso.datetime({ offset: true }).nullable(),
  onboardedAt: z.iso.datetime({ offset: true }).nullable(),
});

export const businessOverviewSchema = z.strictObject({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  taxCode: z.string().trim().min(1),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  zone: z.strictObject({
    id: z.number().int().positive(),
    name: z.string().trim().min(1),
  }),
  operatingStatus: businessOperatingStatusSchema,
  isFdi: z.boolean(),
  reportCycleTypeId: z.number().int().positive().nullable(),
  reportCycleLockedYear: z.number().int().positive().nullable(),
  account: businessOverviewAccountSchema.nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export type BusinessAccountStatus = z.infer<typeof businessAccountStatusSchema>;

export type BusinessOverviewAccount = z.infer<
  typeof businessOverviewAccountSchema
>;

export type BusinessOverview = z.infer<typeof businessOverviewSchema>;
