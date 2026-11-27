import type { ByproductExchangeSection } from '@ecopark-hub/api-contract';

import type { ReviewStep5ByproductExchangeData } from '../../types';
import { answer, text } from './values';

/** Step 5 review data; partner volume is in tonnes. */
export function toReviewStep5(
  s: Partial<ByproductExchangeSection>,
): ReviewStep5ByproductExchangeData {
  return {
    exchange: {
      hasExchanged: answer(s.hasExchanged, 'yes'),
      partners: (s.exchangePartners ?? []).map((partner) => ({
        businessName: partner.name,
        productionType: text(partner.industry),
        volumeTons: partner.volume,
        frequency: partner.frequency,
        exchangeType: partner.exchangeType,
      })),
    },
    materialNeeds: (s.demandRows ?? []).map((row) => ({
      materialType: row.material,
      purpose: text(row.purpose),
    })),
    barriers: {
      codes: s.barriers ?? [],
      other: text(s.barrierOther),
      proposal: text(s.barrierNotes),
    },
    network: {
      sharePublicData: s.sharePublic ?? null,
      features: s.platformFeatures ?? [],
      featureOther: text(s.platformFeatureOther),
    },
  };
}
