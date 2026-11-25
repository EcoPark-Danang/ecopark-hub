import {
  REPORT_STEP_KEYS,
  type ReportStepKey,
} from '@ecopark-hub/api-contract';

import type { ReportStepKey as InternalReportStepKey } from '@generated/prisma/enums.js';

const internalStepKeyByPublicKey = {
  'general-production': 'general_production',
  'environment-eco-industrial': 'environment_eco_industrial',
  'wastewater-reuse': 'wastewater_reuse',
  'solid-waste': 'solid_waste',
  'byproduct-exchange': 'byproduct_exchange',
  emissions: 'emissions',
} as const satisfies Record<ReportStepKey, InternalReportStepKey>;

export const REPORT_STEPS: readonly {
  readonly publicKey: ReportStepKey;
  readonly internalKey: InternalReportStepKey;
}[] = REPORT_STEP_KEYS.map((publicKey) => ({
  publicKey,
  internalKey: internalStepKeyByPublicKey[publicKey],
}));

export const EDITABLE_REPORT_STATUSES = ['draft', 'rejected'] as const;

export const REPORT_READER_ROLES = [
  'admin',
  'data_entry',
  'officer',
  'viewer',
  'business',
] as const;

export const REPORT_AUDIT_ACTIONS = {
  created: 'report.created',
  stepDraftSaved: 'report.step_draft_saved',
  stepCompleted: 'report.step_completed',
  submitted: 'report.submitted',
  approved: 'report.approved',
  rejected: 'report.rejected',
  reopened: 'report.reopened',
} as const;
