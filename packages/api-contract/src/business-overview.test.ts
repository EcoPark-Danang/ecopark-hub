import {
  type BusinessOverview,
  businessAccountStatusSchema,
  businessOverviewSchema,
} from './business-overview.js';
import { describe, expect, expectTypeOf, it } from 'vitest';

const validBusinessOverview: BusinessOverview = {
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
  account: {
    status: 'onboarded',
    invitedAt: '2026-11-01T10:00:00.000Z',
    onboardedAt: '2026-11-02T10:00:00.000Z',
  },
  createdAt: '2026-10-01T10:00:00.000Z',
  updatedAt: '2026-11-02T10:00:00.000Z',
};

describe('business overview contract', () => {
  it('accepts the approved business overview response shape', () => {
    expect(businessOverviewSchema.parse(validBusinessOverview)).toEqual(
      validBusinessOverview,
    );
  });

  it('accepts an overview without a linked portal account and nullable fields', () => {
    expect(
      businessOverviewSchema.parse({
        ...validBusinessOverview,
        email: null,
        phone: null,
        address: null,
        reportCycleTypeId: null,
        reportCycleLockedYear: 2026,
        account: null,
      }),
    ).toMatchObject({
      email: null,
      phone: null,
      address: null,
      reportCycleTypeId: null,
      reportCycleLockedYear: 2026,
      account: null,
    });
  });

  it.each([
    'uninvited',
    'invited',
    'expired',
    'active',
    'onboarded',
    'disabled',
  ] as const)('accepts the %s account status', (status) => {
    expect(businessAccountStatusSchema.parse(status)).toBe(status);
  });

  it('rejects invalid identifiers, statuses, timestamps, and unknown token fields', () => {
    expect(
      businessOverviewSchema.safeParse({
        ...validBusinessOverview,
        id: 0,
      }).success,
    ).toBe(false);
    expect(
      businessOverviewSchema.safeParse({
        ...validBusinessOverview,
        account: { ...validBusinessOverview.account!, status: 'pending' },
      }).success,
    ).toBe(false);
    expect(
      businessOverviewSchema.safeParse({
        ...validBusinessOverview,
        createdAt: 'not-a-date',
      }).success,
    ).toBe(false);
    expect(
      businessOverviewSchema.safeParse({
        ...validBusinessOverview,
        account: {
          ...validBusinessOverview.account!,
          rawToken: 'must-not-cross-the-boundary',
        },
      }).success,
    ).toBe(false);
  });

  it('exposes the overview type with the expected account field', () => {
    expectTypeOf<BusinessOverview>().toHaveProperty('account');
  });
});
