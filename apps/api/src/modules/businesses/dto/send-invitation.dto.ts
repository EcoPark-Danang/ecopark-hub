import { z } from 'zod';

import { BUSINESS_FIELD_LIMITS } from '../businesses.constants.js';

// A body-less POST leaves the body undefined; the email is optional.
export const sendInvitationSchema = z.preprocess(
  (body) => body ?? {},
  z.strictObject({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email().max(BUSINESS_FIELD_LIMITS.emailMaxLength))
      .optional(),
  }),
);

export type SendInvitationDto = z.infer<typeof sendInvitationSchema>;
