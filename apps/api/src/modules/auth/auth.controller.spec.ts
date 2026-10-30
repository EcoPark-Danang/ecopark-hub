import 'reflect-metadata';
import { describe, expect, it } from 'vitest';

import { AuthController } from './auth.controller.js';

describe('AuthController throttling', () => {
  it('limits credential and token endpoints to five requests per minute', () => {
    const methods = [
      AuthController.prototype.login,
      AuthController.prototype.activate,
      AuthController.prototype.requestPasswordReset,
      AuthController.prototype.resetPassword,
    ];

    for (const method of methods) {
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', method)).toBe(5);
      expect(Reflect.getMetadata('THROTTLER:TTLdefault', method)).toBe(60_000);
    }
  });
});
