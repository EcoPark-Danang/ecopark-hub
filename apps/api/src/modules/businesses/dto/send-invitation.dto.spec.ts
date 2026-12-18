import { describe, expect, it } from 'vitest';

import { sendInvitationSchema } from './send-invitation.dto.js';

describe('sendInvitationSchema', () => {
  it('treats a missing or null body as no email', () => {
    expect(sendInvitationSchema.parse(undefined)).toEqual({});
    expect(sendInvitationSchema.parse(null)).toEqual({});
    expect(sendInvitationSchema.parse({})).toEqual({});
  });

  it('trims and lowercases the email', () => {
    expect(sendInvitationSchema.parse({ email: ' Info@Example.VN ' })).toEqual({
      email: 'info@example.vn',
    });
  });

  it('rejects an invalid, too long, or extra field', () => {
    expect(sendInvitationSchema.safeParse({ email: 'nope' }).success).toBe(
      false,
    );
    expect(
      sendInvitationSchema.safeParse({ email: `${'a'.repeat(251)}@x.vn` })
        .success,
    ).toBe(false);
    expect(
      sendInvitationSchema.safeParse({ email: 'a@x.vn', extra: 1 }).success,
    ).toBe(false);
  });
});
