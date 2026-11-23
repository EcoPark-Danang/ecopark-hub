import type { ReportStepKey } from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';
import { toGeneralProductionSection } from './general-production.section.js';

type CompletedSectionReader = (
  report: ReportDetailRecord,
) => Record<string, unknown>;

/** Builds each completed step's section from its normalized tables. */
export const COMPLETED_SECTION_READERS: Partial<
  Record<ReportStepKey, CompletedSectionReader>
> = {
  'general-production': toGeneralProductionSection,
};
