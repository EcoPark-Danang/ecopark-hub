import { describe, expect, it } from 'vitest';

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordFormSchema,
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
