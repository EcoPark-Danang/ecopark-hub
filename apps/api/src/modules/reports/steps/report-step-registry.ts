import type { z } from 'zod';

import type { ReportStepKey } from '@ecopark-hub/api-contract';

import { REPORT_STEPS } from '../reports.constants.js';
import {
  deepPartialReportStep,
  reportStepSchemas,
} from './report-step-schemas.js';

export const REPORT_STEP_REGISTRY = Object.freeze(
  REPORT_STEPS.map(({ publicKey, internalKey }) => {
    const fullSchema = reportStepSchemas[publicKey];
    return {
      publicKey,
      internalKey,
      fullSchema,
      draftSchema: deepPartialReportStep(fullSchema),
      normalizer: publicKey,
    } as const;
  }),
);

type CompletePayloadByKey = {
  [Key in ReportStepKey]: z.output<(typeof reportStepSchemas)[Key]>;
};

const completeSchemaByKey: {
  [Key in ReportStepKey]: z.ZodType<CompletePayloadByKey[Key]>;
} = reportStepSchemas;

const draftSchemaByKey = new Map(
  REPORT_STEP_REGISTRY.map(({ publicKey, draftSchema }) => [
    publicKey,
    draftSchema,
  ]),
);

export function validateDraftPayload(stepKey: ReportStepKey, data: unknown) {
  const schema = draftSchemaByKey.get(stepKey);
  if (!schema) throw new Error(`Missing draft schema for ${stepKey}.`);
  return schema.parse(data);
}

export function validateCompletePayload<Key extends ReportStepKey>(
  stepKey: Key,
  data: unknown,
): CompletePayloadByKey[Key] {
  return completeSchemaByKey[stepKey].parse(data);
}
