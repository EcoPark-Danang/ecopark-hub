import { describe, expect, it } from 'vitest';

import { changePasswordSchema, profileUpdateSchema } from './schemas';

describe('profileUpdateSchema', () => {
  it('accepts an empty phone number', () => {
    expect(
      profileUpdateSchema.safeParse({
        fullName: 'Quản trị viên',
        phone: '',
      }).success,
    ).toBe(true);
  });

  it('rejects an invalid phone number', () => {
    expect(
      profileUpdateSchema.safeParse({
        fullName: 'Quản trị viên',
        phone: '123',
      }).success,
    ).toBe(false);
  });
});

describe('changePasswordSchema', () => {
  it('requires matching confirmation', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'Admin@12345',
      newPassword: 'NewAdmin@12345',
      confirmPassword: 'Different@12345',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['confirmPassword']);
    }
  });

  it('accepts a valid password change', () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: 'Admin@12345',
        newPassword: 'NewAdmin@12345',
        confirmPassword: 'NewAdmin@12345',
      }).success,
    ).toBe(true);
  });
});
