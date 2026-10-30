import { Injectable } from '@nestjs/common';

type ProfileRecord = {
  id: number;
  email: string;
  fullName: string;
  role: string;
  status: string;
  businessId: number | null;
  phone: string | null;
  onboardedAt: Date | null;
  business: { name: string; zoneId: number; zone: { name: string } } | null;
  officerAssignments: Array<{ zoneId: number; zone: { name: string } }>;
};

@Injectable()
export class ProfileMapper {
  toProfile(user: ProfileRecord) {
    const zoneIds =
      user.role === 'business' && user.business
        ? [user.business.zoneId]
        : user.officerAssignments.map(({ zoneId }) => zoneId);
    const zoneName =
      user.role === 'business'
        ? (user.business?.zone.name ?? null)
        : user.officerAssignments.length === 1
          ? (user.officerAssignments[0]?.zone.name ?? null)
          : null;

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      businessId: user.businessId,
      zoneIds,
      onboardingRequired: user.role === 'business' && !user.onboardedAt,
      phone: user.phone,
      businessName: user.business?.name ?? null,
      zoneName,
    };
  }
}
