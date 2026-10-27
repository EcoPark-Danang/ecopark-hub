import { describe, expect, it } from 'vitest';

import { ROLE_LABELS, isInternalRole, isRole, roleHome } from './role';

describe('role helpers', () => {
  it('accepts only supported roles', () => {
    expect(isRole('admin')).toBe(true);
    expect(isRole('business')).toBe(true);
    expect(isRole('owner')).toBe(false);
    expect(isRole(null)).toBe(false);
  });

  it('separates internal and business roles', () => {
    expect(isInternalRole('admin')).toBe(true);
    expect(isInternalRole('officer')).toBe(true);
    expect(isInternalRole('viewer')).toBe(true);
    expect(isInternalRole('business')).toBe(false);
  });

  it('maps every role to a home route', () => {
    expect(roleHome('admin')).toBe('/tong-quan');
    expect(roleHome('officer')).toBe('/tong-quan');
    expect(roleHome('viewer')).toBe('/tong-quan');
    expect(roleHome('business')).toBe('/doanh-nghiep');
  });

  it('provides a Vietnamese label for every role', () => {
    expect(Object.keys(ROLE_LABELS)).toHaveLength(4);
    expect(ROLE_LABELS.viewer).toBe('Người xem');
  });
});
