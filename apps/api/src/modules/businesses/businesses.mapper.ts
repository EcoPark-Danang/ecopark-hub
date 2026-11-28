import { Injectable } from '@nestjs/common';

import type { BusinessDetail } from '@ecopark-hub/api-contract';

import type { BusinessOperatingStatus } from './businesses.constants.js';
import type { BusinessDetailRecord } from './businesses.repository.js';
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
    let invitationStatus: BusinessListItem['invitationStatus'] = 'uninvited';
    if (user?.status === 'disabled') invitationStatus = 'disabled';
    else if (user?.status === 'active') {
      invitationStatus = user.onboardedAt ? 'onboarded' : 'active';
    } else if (user?.status === 'invited') {
      invitationStatus =
        user.accountTokens[0] && user.accountTokens[0].expiresAt > now
          ? 'invited'
          : 'expired';
    }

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
      invitationStatus,
      invitedAt: user?.createdAt.toISOString() ?? null,
      onboardedAt: user?.onboardedAt?.toISOString() ?? null,
      createdAt: business.createdAt.toISOString(),
    };
  }
}
