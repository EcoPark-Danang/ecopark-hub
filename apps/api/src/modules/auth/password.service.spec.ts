import { describe, expect, it } from 'vitest';

import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  it('hashes and verifies a password without returning the source password', async () => {
    const service = new PasswordService();
    const password = 'Strong-password-123!';

    const hash = await service.hash(password);

    expect(hash).not.toBe(password);
    await expect(service.verify(hash, password)).resolves.toBe(true);
    await expect(service.verify(hash, 'wrong-password')).resolves.toBe(false);
  });
});
