import { Injectable } from '@nestjs/common';

import type {
  BusinessDetail,
  BusinessOverview,
} from '@ecopark-hub/api-contract';

import type {
  BusinessInvitationStatus,
  BusinessOperatingStatus,
} from './businesses.constants.js';
import type {
  BusinessDetailRecord,
  BusinessOverviewRecord,
} from './businesses.repository.js';
import type {
  BusinessListItem,
  BusinessMutationRecord,
  BusinessMutationResult,
} from './dto/business-response.dto.js';

type BusinessRecord = {
  id: number;
  name: string;
  taxCode: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  zoneId: number;
  zone: { name: string };
  operatingStatus: BusinessOperatingStatus;
  isFdi: boolean;
  reportCycleTypeId: number | null;
  createdAt: Date;
  user: {
    status: string;
    createdAt: Date;
    onboardedAt: Date | null;
    accountTokens: Array<{ expiresAt: Date }>;
  } | null;
};

type BusinessAccountRecord = {
  status: string;
  createdAt: Date;
  onboardedAt: Date | null;
  accountTokens: Array<{ expiresAt: Date }>;
};

function invitationStatus(
  user: BusinessAccountRecord | null,
  now: Date,
): BusinessInvitationStatus {
  if (!user) return 'uninvited';
  if (user.status === 'disabled') return 'disabled';
  if (user.status === 'active') {
    return user.onboardedAt ? 'onboarded' : 'active';
  }
  if (user.status === 'invited') {
    return user.accountTokens[0] && user.accountTokens[0].expiresAt > now
      ? 'invited'
      : 'expired';
  }
  return 'uninvited';
}

@Injectable()
export class BusinessesMapper {
  toDetail(business: BusinessDetailRecord): BusinessDetail {
    return {
      id: business.id,
      name: business.name,
      taxCode: business.taxCode,
      email: business.email,
      phone: business.phone,
      address: business.address,
      zone: business.zone,
      operatingStatus: business.operatingStatus,
      isFdi: business.isFdi,
      reportCycleTypeId: business.reportCycleTypeId,
      reportCycleLockedYear: business.reportCycleLockedYear,
    };
  }

  toOverview(
    business: BusinessOverviewRecord,
    now = new Date(Date.now()),
  ): BusinessOverview {
    const status = invitationStatus(business.user, now);

    return {
      id: business.id,
      name: business.name,
      taxCode: business.taxCode,
      email: business.email,
      phone: business.phone,
      address: business.address,
      zone: business.zone,
      operatingStatus: business.operatingStatus,
      isFdi: business.isFdi,
      reportCycleTypeId: business.reportCycleTypeId,
      reportCycleLockedYear: business.reportCycleLockedYear,
      account: business.user
        ? {
            status,
            invitedAt: business.user.createdAt.toISOString(),
            onboardedAt: business.user.onboardedAt?.toISOString() ?? null,
          }
        : null,
      createdAt: business.createdAt.toISOString(),
      updatedAt: business.updatedAt.toISOString(),
    };
  }

  toMutationResult(
    business: BusinessMutationRecord,
    reportCycleLockedYear: number | null,
  ): BusinessMutationResult {
    return {
      id: business.id,
      name: business.name,
      taxCode: business.taxCode,
      email: business.email,
      phone: business.phone,
      address: business.address,
      zoneId: business.zoneId,
      operatingStatus: business.operatingStatus,
      isFdi: business.isFdi,
      reportCycleTypeId: business.reportCycleTypeId,
      reportCycleLockedYear,
      createdAt: business.createdAt.toISOString(),
      updatedAt: business.updatedAt.toISOString(),
    };
  }

  toListItem(
    business: BusinessRecord,
    now: Date,
    reportCycleLockedYear: number | null,
  ): BusinessListItem {
    const user = business.user;
    const status = invitationStatus(user, now);

    return {
      id: business.id,
      name: business.name,
      taxCode: business.taxCode,
      email: business.email,
      phone: business.phone,
      address: business.address,
      zoneId: business.zoneId,
      zoneName: business.zone.name,
      operatingStatus: business.operatingStatus,
      isFdi: business.isFdi,
      reportCycleTypeId: business.reportCycleTypeId,
      reportCycleLockedYear,
      invitationStatus: status,
      invitedAt: user?.createdAt.toISOString() ?? null,
      onboardedAt: user?.onboardedAt?.toISOString() ?? null,
      createdAt: business.createdAt.toISOString(),
    };
  }
}
