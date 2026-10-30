import { describe, expect, it } from 'vitest';

import {
  DEFAULT_INVITATION_EXPIRY_HOURS,
  getInvitationExpiryHours,
} from './invitation.config.js';

describe('getInvitationExpiryHours', () => {
  it('defaults to 240 hours when the environment value is absent', () => {
    const config = { get: () => undefined } as never;

    expect(getInvitationExpiryHours(config)).toBe(
      DEFAULT_INVITATION_EXPIRY_HOURS,
    );
  });

  it('reads a configured positive integer', () => {
    const config = { get: () => '168' } as never;

    expect(getInvitationExpiryHours(config)).toBe(168);
  });

  it('falls back for invalid values', () => {
    const config = { get: () => '0' } as never;

    expect(getInvitationExpiryHours(config)).toBe(
      DEFAULT_INVITATION_EXPIRY_HOURS,
    );
  });
});
