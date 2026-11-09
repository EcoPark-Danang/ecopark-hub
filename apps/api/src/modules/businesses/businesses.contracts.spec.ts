import { describe, expect, it } from 'vitest';

import {
  BUSINESS_INVITATION_FILTERS,
  BUSINESS_OPERATING_STATUSES,
} from './businesses.constants.js';
import { businessesQuerySchema } from './dto/businesses-query.dto.js';
import { createBusinessSchema } from './dto/create-business.dto.js';
import { updateBusinessSchema } from './dto/update-business.dto.js';

describe('business feature contracts', () => {
  it('validates and strips unknown create fields', () => {
    const parsed = createBusinessSchema.parse({
      name: ' Example Co ',
      taxCode: '0401234567',
      email: 'contact@example.com',
      phone: '0900000000',
      address: 'Da Nang',
      zoneId: 1,
      operatingStatus: BUSINESS_OPERATING_STATUSES[0],
      ignored: 'legacy-compatible-field',
    });

    expect(parsed.name).toBe('Example Co');
    expect(parsed).not.toHaveProperty('ignored');
  });

  it('rejects values that exceed database column limits', () => {
    expect(() =>
      createBusinessSchema.parse({
        name: 'x'.repeat(301),
        taxCode: '0401234567',
        email: 'contact@example.com',
        phone: '0900000000',
        address: 'Da Nang',
        zoneId: 1,
        operatingStatus: 'active',
      }),
    ).toThrow();

    expect(() =>
      createBusinessSchema.parse({
        name: 'Example Co',
        taxCode: '0401234567',
        email: 'contact@example.com',
        phone: '0900000000',
        address: 'Da Nang',
        zoneId: 1,
        operatingStatus: 'active',
        isFdi: 'yes',
      }),
    ).toThrow();
  });

  it('rejects an empty update', () => {
    expect(() => updateBusinessSchema.parse({})).toThrow();
  });

  it('defaults pagination and accepts lifecycle group filters', () => {
    expect(businessesQuerySchema.parse({})).toMatchObject({
      page: 1,
      limit: 20,
    });

    for (const status of BUSINESS_INVITATION_FILTERS) {
      expect(() => businessesQuerySchema.parse({ status })).not.toThrow();
    }

    expect(() => businessesQuerySchema.parse({ status: 'unknown' })).toThrow();
    expect(() => businessesQuerySchema.parse({ limit: 101 })).toThrow();
  });
});
