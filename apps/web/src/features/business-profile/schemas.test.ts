import { describe, expect, it } from 'vitest';

import { businessOnboardingRequestSchema } from './schemas';

const validInput = {
  name: 'Công ty Example',
  email: 'contact@example.com',
  phone: '0900000000',
  address: 'Đà Nẵng',
  operatingStatus: 'active',
  isFdi: false,
  reportCycleTypeId: 1,
} as const;

describe('businessOnboardingRequestSchema', () => {
  it('accepts editable onboarding fields', () => {
    expect(businessOnboardingRequestSchema.parse(validInput)).toEqual(
      validInput,
    );
  });

  it('rejects attempts to change immutable tax code or industrial zone', () => {
    expect(() =>
      businessOnboardingRequestSchema.parse({
        ...validInput,
        taxCode: '0409999999',
      }),
    ).toThrow();
    expect(() =>
      businessOnboardingRequestSchema.parse({ ...validInput, zoneId: 9 }),
    ).toThrow();
  });
});
