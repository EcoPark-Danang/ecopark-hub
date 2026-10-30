import { Injectable } from '@nestjs/common';

type AuthUserRecord = {
  id: number;
  email: string;
  fullName: string;
  role: string;
  status: string;
  businessId: number | null;
  onboardedAt: Date | null;
  business?: { taxCode: string; zoneId: number } | null;
  officerAssignments?: Array<{ zoneId: number }>;
};

@Injectable()
export class AuthMapper {
  toAuthenticatedUser(user: AuthUserRecord) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      businessId: user.businessId,
      onboardedAt: user.onboardedAt,
      zoneIds:
        user.role === 'business' && user.business
          ? [user.business.zoneId]
          : (user.officerAssignments?.map(({ zoneId }) => zoneId) ?? []),
      onboardingRequired: user.role === 'business' && !user.onboardedAt,
    };
  }
}
