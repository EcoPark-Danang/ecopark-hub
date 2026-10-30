import type { ConfigService } from '@nestjs/config';

export const DEFAULT_INVITATION_EXPIRY_HOURS = 240;

export function getInvitationExpiryHours(config: ConfigService): number {
  const configuredHours = Number(
    config.get<string | number>('INVITATION_EXPIRY_HOURS'),
  );

  return Number.isInteger(configuredHours) && configuredHours > 0
    ? configuredHours
    : DEFAULT_INVITATION_EXPIRY_HOURS;
}
