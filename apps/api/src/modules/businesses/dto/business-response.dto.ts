import type {
  BusinessInvitationStatus,
  BusinessOperatingStatus,
} from '../businesses.constants.js';

export type BusinessMutationRecord = {
  id: number;
  name: string;
  taxCode: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  zoneId: number;
  operatingStatus: BusinessOperatingStatus;
  isFdi: boolean;
  reportCycleTypeId: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export type BusinessMutationResult = {
  id: number;
  name: string;
  taxCode: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  zoneId: number;
  operatingStatus: BusinessOperatingStatus;
  isFdi: boolean;
  reportCycleTypeId: number | null;
  reportCycleLockedYear: number | null;
  createdAt: string;
  updatedAt: string;
};

export type BusinessListItem = {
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
  reportCycleTypeId: number | null;
  reportCycleLockedYear: number | null;
  invitationStatus: BusinessInvitationStatus;
  invitedAt: string | null;
  onboardedAt: string | null;
  createdAt: string;
};

export type BusinessDeletionResult = {
  id: number;
  deletedAt: string;
};
