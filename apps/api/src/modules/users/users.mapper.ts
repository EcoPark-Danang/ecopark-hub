import { Injectable } from '@nestjs/common';

type UserRecord = {
  id: number;
  email: string;
  fullName: string;
  role: string;
  status: string;
  phone: string | null;
  onboardedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
};

@Injectable()
export class UsersMapper {
  toItem(user: UserRecord) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      phone: user.phone,
      zoneIds: [],
      invitedAt:
        user.status === 'invited' ? user.createdAt.toISOString() : null,
      onboardedAt: user.onboardedAt?.toISOString() ?? null,
      lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
      invitationExpired: false,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
