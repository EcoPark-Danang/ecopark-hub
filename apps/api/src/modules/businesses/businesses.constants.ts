import { BUSINESS_CYCLE_CHANGED_ACTION } from '@shared/report-periods/cycle-change.js';

export const BUSINESS_OPERATING_STATUSES = [
  'active',
  'temporarily_closed',
  'closed',
] as const;

export type BusinessOperatingStatus =
  (typeof BUSINESS_OPERATING_STATUSES)[number];

export const BUSINESS_INVITATION_STATUSES = [
  'uninvited',
  'invited',
  'expired',
  'active',
  'onboarded',
  'disabled',
] as const;

export type BusinessInvitationStatus =
  (typeof BUSINESS_INVITATION_STATUSES)[number];

export const BUSINESS_INVITATION_FILTERS = [
  'all',
  'uninvited',
  'pending',
  'invited',
  'expired',
  'activated',
  'active',
  'onboarded',
  'disabled',
] as const;

export type BusinessInvitationFilter =
  (typeof BUSINESS_INVITATION_FILTERS)[number];

export const BUSINESS_STATS_STATUSES = [
  'uninvited',
  'pending',
  'activated',
  'disabled',
] as const;

export type BusinessStatsStatus = (typeof BUSINESS_STATS_STATUSES)[number];

export const BUSINESS_TAX_CODE_PATTERN = /^\d{10}(-\d{3})?$/;

export const BUSINESS_FIELD_LIMITS = {
  nameMinLength: 2,
  nameMaxLength: 300,
  emailMaxLength: 255,
  phoneMinLength: 8,
  phoneMaxLength: 30,
  addressMinLength: 3,
  addressMaxLength: 500,
  taxCodeMaxLength: 20,
} as const;

export const BUSINESS_QUERY_LIMITS = {
  minId: 1,
  defaultPage: 1,
  defaultLimit: 20,
  minPage: 1,
  minLimit: 1,
  maxLimit: 100,
} as const;

export const BUSINESS_AUDIT_ACTIONS = {
  created: 'business.created',
  updated: 'business.updated',
  deleted: 'business.deleted',
  invitationSent: 'business.invitation_sent',
  cycleChanged: BUSINESS_CYCLE_CHANGED_ACTION,
} as const;
