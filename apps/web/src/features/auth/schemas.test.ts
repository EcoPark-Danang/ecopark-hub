import { describe, expect, it } from 'vitest';

import {
  activationPreviewSchema,
  businessRegisterSchema,
  forgotPasswordSchema,
  loginSchema,
  registerRequestSchema,
  resetPasswordFormSchema,
  staffRegisterSchema,
} from './schemas';

describe('loginSchema', () => {
  it('accepts business tax-code login and staff email login', () => {
    expect(
      loginSchema.safeParse({
        type: 'business',
        taxCode: '0401234567',
        password: 'Admin@12345',
      }).success,
    ).toBe(true);
    expect(
      loginSchema.safeParse({
        type: 'staff',
        email: 'admin@ecopark.local',
        password: 'Admin@12345',
      }).success,
    ).toBe(true);
  });

  it('rejects an invalid email and an empty password', () => {
    expect(
      loginSchema.safeParse({
        type: 'staff',
        email: 'not-an-email',
        password: '',
      }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        type: 'business',
        taxCode: 'invalid',
        password: '',
      }).success,
    ).toBe(false);
  });
});

describe('password reset schemas', () => {
  it('accepts tax code for a business and email for staff', () => {
    expect(
      forgotPasswordSchema.safeParse({
        type: 'business',
        taxCode: '0401234567',
      }).success,
    ).toBe(true);
    expect(
      forgotPasswordSchema.safeParse({
        type: 'staff',
        email: 'admin@ecopark.local',
      }).success,
    ).toBe(true);
  });

  it('requires matching passwords with at least eight characters', () => {
    expect(
      resetPasswordFormSchema.safeParse({
        password: 'New-Password!',
        confirmPassword: 'New-Password!',
      }).success,
    ).toBe(true);
    expect(
      resetPasswordFormSchema.safeParse({
        password: 'New-Password!',
        confirmPassword: 'different',
      }).success,
    ).toBe(false);
  });
});

describe('activation preview schema', () => {
  it('accepts business and staff recipient previews', () => {
    expect(
      activationPreviewSchema.safeParse({
        status: 'valid',
        accountType: 'business',
        maskedEmail: 'b***@ecopark.local',
        recipient: {
          kind: 'business',
          name: 'Công ty TNHH Minh Phát',
          taxCode: '0401234567',
        },
      }).success,
    ).toBe(true);
    expect(
      activationPreviewSchema.safeParse({
        status: 'valid',
        accountType: 'staff',
        maskedEmail: 'o***@danang.gov.vn',
        recipient: { kind: 'staff', name: 'Nguyễn Văn A' },
      }).success,
    ).toBe(true);
  });

  it('rejects a recipient kind that does not match the account type', () => {
    const result = activationPreviewSchema.safeParse({
      status: 'valid',
      accountType: 'business',
      maskedEmail: 'c***@example.com',
      recipient: { kind: 'staff', name: 'Nguyễn Văn A' },
    });

    expect(result.success).toBe(false);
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
