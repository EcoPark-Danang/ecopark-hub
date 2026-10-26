import { describe, expect, it } from 'vitest';

import {
  businessRegisterSchema,
  loginSchema,
  registerRequestSchema,
  staffRegisterSchema,
} from './schemas';

describe('loginSchema', () => {
  it('accepts a valid email and password', () => {
    expect(
      loginSchema.safeParse({
        email: 'admin@ecopark.local',
        password: 'Admin@12345',
      }).success,
    ).toBe(true);
  });

  it('rejects an invalid email and an empty password', () => {
    expect(
      loginSchema.safeParse({ email: 'not-an-email', password: '' }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        email: 'admin@ecopark.local',
        password: '',
      }).success,
    ).toBe(false);
  });
});

describe('businessRegisterSchema', () => {
  it('accepts a complete business registration', () => {
    const result = businessRegisterSchema.safeParse({
      accountType: 'business',
      companyName: 'Công ty Minh Phát',
      taxCode: '0401234567',
      zoneId: '1',
      contactName: 'Nguyễn Minh',
      email: 'contact@minhphat.vn',
      phone: '0901234567',
      password: 'Business@12345',
    });

    expect(result.success).toBe(true);
  });

  it('rejects an invalid tax code and phone number', () => {
    const result = businessRegisterSchema.safeParse({
      accountType: 'business',
      companyName: 'Công ty Minh Phát',
      taxCode: 'abc',
      zoneId: '1',
      contactName: 'Nguyễn Minh',
      email: 'contact@minhphat.vn',
      phone: '123',
      password: 'Business@12345',
    });

    expect(result.success).toBe(false);
  });
});

describe('staffRegisterSchema', () => {
  it('requires a zone for officers', () => {
    const result = staffRegisterSchema.safeParse({
      accountType: 'staff',
      fullName: 'Nguyễn Văn Kiểm',
      email: 'officer@ecopark.local',
      phone: '0902345678',
      requestedRole: 'officer',
      zoneId: '',
      password: 'Officer@12345',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['zoneId']);
    }
  });

  it('allows viewers without a zone', () => {
    const result = staffRegisterSchema.safeParse({
      accountType: 'staff',
      fullName: 'Trần Thị Xem',
      email: 'viewer@ecopark.local',
      phone: '0903456789',
      requestedRole: 'viewer',
      zoneId: '',
      password: 'Viewer@12345',
    });

    expect(result.success).toBe(true);
  });
});

describe('registerRequestSchema', () => {
  it('accepts the numeric payload sent to the BFF', () => {
    const result = registerRequestSchema.safeParse({
      accountType: 'business',
      companyName: 'Công ty Minh Phát',
      taxCode: '0401234567',
      zoneId: 1,
      contactName: 'Nguyễn Minh',
      email: 'contact@minhphat.vn',
      phone: '0901234567',
      password: 'Business@12345',
    });

    expect(result.success).toBe(true);
  });
});
