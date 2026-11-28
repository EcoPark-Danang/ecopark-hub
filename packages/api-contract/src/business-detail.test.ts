import { businessDetailSchema } from './business-detail.js';
import { describe, expect, it } from 'vitest';

const validBusinessDetail = {
  id: 101,
  name: 'Công ty A',
  taxCode: '0101234567',
  email: 'contact@example.com',
  phone: '0900000000',
  address: 'KCN Hòa Khánh, Đà Nẵng',
  zone: { id: 1, name: 'KCN Hòa Khánh' },
  operatingStatus: 'active',
  isFdi: false,
  reportCycleTypeId: 1,
  reportCycleLockedYear: null,
} as const;

describe('businessDetailSchema', () => {
  it('accepts the approved business detail response shape', () => {
    expect(businessDetailSchema.parse(validBusinessDetail)).toEqual(
      validBusinessDetail,
    );
  });

  it('accepts nullable profile and cycle fields', () => {
    expect(
      businessDetailSchema.parse({
        ...validBusinessDetail,
        email: null,
        phone: null,
        address: null,
        reportCycleTypeId: null,
        reportCycleLockedYear: 2026,
      }),
    ).toMatchObject({
      email: null,
      phone: null,
      address: null,
      reportCycleTypeId: null,
      reportCycleLockedYear: 2026,
    });
  });

  it('rejects missing identity or zone fields', () => {
    expect(
      businessDetailSchema.safeParse({
        ...validBusinessDetail,
        name: undefined,
      }).success,
    ).toBe(false);
    expect(
      businessDetailSchema.safeParse({
        ...validBusinessDetail,
        zone: undefined,
      }).success,
    ).toBe(false);
  });

  it('rejects unknown fields so BE and web cannot drift silently', () => {
    expect(
      businessDetailSchema.safeParse({
        ...validBusinessDetail,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});
