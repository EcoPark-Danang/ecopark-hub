import { describe, expect, it } from 'vitest';

import { HealthController } from './health.controller.js';

describe('HealthController liveness', () => {
  it('returns ok without requiring a database dependency', () => {
    expect(new HealthController().getHealth()).toEqual({ status: 'ok' });
  });
});
