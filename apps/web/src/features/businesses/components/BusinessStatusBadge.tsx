import { cn } from '@/lib/utils';

import { BUSINESS_INVITATION_STATUS_CONFIG } from '../constants';
import type { BusinessInvitationStatus } from '../types';

type BusinessStatusBadgeProps = {
  status: BusinessInvitationStatus;
  className?: string;
};

export function BusinessStatusBadge({
  status,
  className,
}: BusinessStatusBadgeProps) {
  const config =
    BUSINESS_INVITATION_STATUS_CONFIG[status] ??
    BUSINESS_INVITATION_STATUS_CONFIG.uninvited;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
        config.bgClass,
        config.textClass,
        config.borderClass,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', config.dotClass)} />
      <Icon className="size-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
