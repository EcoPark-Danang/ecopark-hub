import type { ReportStepKey } from '@ecopark-hub/api-contract';

import type { ReportDetailRecord } from '../reports.repository.js';
import { toByproductExchangeSection } from './byproduct-exchange.section.js';
import { toEnvironmentEcoIndustrialSection } from './environment-eco-industrial.section.js';
import { toGeneralProductionSection } from './general-production.section.js';
import { toSolidWasteSection } from './solid-waste.section.js';
import { toWastewaterReuseSection } from './wastewater-reuse.section.js';

type CompletedSectionReader = (
  report: ReportDetailRecord,
) => Record<string, unknown>;

/** Builds each completed step's section from its normalized tables. */
export const COMPLETED_SECTION_READERS: Partial<
  Record<ReportStepKey, CompletedSectionReader>
> = {
  'general-production': toGeneralProductionSection,
  'environment-eco-industrial': toEnvironmentEcoIndustrialSection,
  'wastewater-reuse': toWastewaterReuseSection,
  'solid-waste': toSolidWasteSection,
  'byproduct-exchange': toByproductExchangeSection,
};
