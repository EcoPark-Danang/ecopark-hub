export type BusinessOperatingStatus =
  'active' | 'temporarily_closed' | 'closed';

export type BusinessInvitationStatus =
  'uninvited' | 'invited' | 'expired' | 'active' | 'onboarded' | 'disabled';

export type Business = {
  id: number;
  name: string;
  taxCode: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  zoneId: number;
  zoneName: string;
  operatingStatus: BusinessOperatingStatus;
  isFdi: boolean;
  reportCycleTypeId?: number | null | undefined;
  reportCycleLockedYear?: number | null | undefined;
  invitationStatus: BusinessInvitationStatus;
  invitedAt?: string | null | undefined;
  onboardedAt?: string | null | undefined;
  createdAt: string;
};

export type BusinessStats = {
  total: number;
  uninvited: number;
  pending: number;
  activated: number;
  disabled: number;
};

export type SendInvitationResult = {
  status: 'sent';
  businessId?: number | undefined;
  message?: string | undefined;
};

export type BulkInvitationResult = {
  total: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  results: Array<{
    businessId: number;
    status: 'sent' | 'failed' | 'skipped';
    reason?: string | undefined;
  }>;
};
