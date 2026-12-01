import { z } from 'zod';

const businessOperatingStatusSchema = z.enum([
  'active',
  'temporarily_closed',
  'closed',
]);

export const businessDetailSchema = z.strictObject({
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
});

export type BusinessDetail = z.infer<typeof businessDetailSchema>;
