import type { OffsetPaginationMeta } from '@/types/pagination';

export type UserRole = 'admin' | 'officer' | 'viewer' | 'data_entry';
export type UserStatus = 'invited' | 'active' | 'disabled';
export type ManagedUser = {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  phone: string | null;
  zoneIds: number[];
  invitedAt: string | null;
  onboardedAt: string | null;
  lastLoginAt: string | null;
  invitationExpired: boolean;
  createdAt: string;
};

export type UserListResult = {
  items: ManagedUser[];
  total: number;
  stats: { total: number; invited: number; active: number; disabled: number };
  pagination: OffsetPaginationMeta;
};
export { USER_ROLE_LABELS } from './constants';
