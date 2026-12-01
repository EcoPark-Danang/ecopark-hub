import type {
  ByproductExchangeSection,
  EmissionsSection,
  EnvironmentEcoIndustrialSection,
  GeneralProductionSection,
  ReportStatus,
  ReportStepKey,
  SolidWasteSection,
  WastewaterReuseSection,
} from '@ecopark-hub/api-contract';

import { REVIEW_STEPS } from '../config/review-steps';
import type { ReportReviewDetail } from '../types';
import { parseReviewNote } from '../utils/review-note';
import type { ReportReviewResponse } from './report-review.schema';
import { toReviewStep5 } from './steps/byproduct-exchange.mapper';
import { toReviewStep6 } from './steps/emissions.mapper';
import { toReviewStep2 } from './steps/environment-eco-industrial.mapper';
import { toReviewStep1 } from './steps/general-production.mapper';
import { toReviewStep4 } from './steps/solid-waste.mapper';
import { toReviewStep3 } from './steps/wastewater-reuse.mapper';

const STATUS_LABELS: Record<ReportStatus, string> = {
  draft: 'Bản nháp',
  under_review: 'Chờ thẩm định',
  approved: 'Đã duyệt',
  rejected: 'Yêu cầu bổ sung',
  overdue: 'Quá hạn',
};

type Sections = {
  'general-production': GeneralProductionSection;
  'environment-eco-industrial': EnvironmentEcoIndustrialSection;
  'wastewater-reuse': WastewaterReuseSection;
  'solid-waste': SolidWasteSection;
  'byproduct-exchange': ByproductExchangeSection;
  emissions: EmissionsSection;
};

/**
 * Only completed steps carry the contract read shape; a draft step holds the
 * raw form draft, so it is treated as not filled in.
 */
function completedSection<K extends ReportStepKey>(
  response: ReportReviewResponse,
  key: K,
): Partial<Sections[K]> {
  const section = response.sections[key];

  return response.progress[key].status === 'completed' && section
    ? (section as Partial<Sections[K]>)
    : {};
}

export function toReportReviewDetail(
  response: ReportReviewResponse,
): ReportReviewDetail {
  const step1 = toReviewStep1(
    completedSection(response, 'general-production'),
    response.businessSnapshot,
  );
  const reporter = step1.reporter;
  const review = parseReviewNote(response.reviewNote ?? null);
  const stepUpdatedAt: ReportReviewDetail['stepUpdatedAt'] = {};

  for (const { key } of REVIEW_STEPS) {
    const completedAt = response.progress[key].completedAt;
    if (completedAt) stepUpdatedAt[key] = completedAt;
  }

  return {
    id: response.id,
    status: response.status,
    version: response.version,
    statusLabel: STATUS_LABELS[response.status],
    periodLabel: response.periodSnapshot?.name ?? '',
    businessName: step1.business.name,
    zoneLabel: step1.business.zoneName,
    submitterLabel: reporter
      ? [reporter.name, reporter.title].filter(Boolean).join(' · ')
      : '',
    submittedAt: response.submittedAt,
    stepUpdatedAt,
    stepNotes: review.stepNotes,
    reviewComment: review.comment,
    steps: {
      'general-production': step1,
      'environment-eco-industrial': toReviewStep2(
        completedSection(response, 'environment-eco-industrial'),
      ),
      'wastewater-reuse': toReviewStep3(
        completedSection(response, 'wastewater-reuse'),
      ),
      'solid-waste': toReviewStep4(completedSection(response, 'solid-waste')),
      'byproduct-exchange': toReviewStep5(
        completedSection(response, 'byproduct-exchange'),
      ),
      emissions: toReviewStep6(completedSection(response, 'emissions')),
    },
  };
}
