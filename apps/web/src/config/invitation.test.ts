import { describe, expect, it } from 'vitest';

import {
  DEFAULT_INVITATION_EXPIRY_HOURS,
  resolveInvitationExpiryHours,
} from './invitation';

describe('resolveInvitationExpiryHours', () => {
  it('defaults to 240 hours when the environment value is absent', () => {
    expect(resolveInvitationExpiryHours(undefined)).toBe(
      DEFAULT_INVITATION_EXPIRY_HOURS,
    );
  });

  it('accepts a positive integer override', () => {
    expect(resolveInvitationExpiryHours('168')).toBe(168);
  });

  it('falls back for invalid values', () => {
    expect(resolveInvitationExpiryHours('0')).toBe(
      DEFAULT_INVITATION_EXPIRY_HOURS,
    );
    expect(resolveInvitationExpiryHours('not-a-number')).toBe(
      DEFAULT_INVITATION_EXPIRY_HOURS,
    );
  });
});
