export const DEFAULT_INVITATION_EXPIRY_HOURS = 240;

export function resolveInvitationExpiryHours(
  value: string | undefined,
): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0
    ? parsed
    : DEFAULT_INVITATION_EXPIRY_HOURS;
}

export const INVITATION_EXPIRY_HOURS = resolveInvitationExpiryHours(
  process.env.NEXT_PUBLIC_INVITATION_EXPIRY_HOURS,
);
