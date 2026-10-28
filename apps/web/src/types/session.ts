import { z } from 'zod';

import { ROLES } from './role';

export const sessionUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.email(),
  fullName: z.string().min(1),
  role: z.enum(ROLES),
  status: z.enum(['invited', 'active', 'disabled']),
  businessId: z.number().int().positive().nullable(),
  zoneIds: z.array(z.number().int().positive()),
  onboardingRequired: z.boolean(),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;
