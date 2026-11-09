import { describe, expect, it } from 'vitest';

import { businessListResponseSchema } from './schemas';

describe('business stats contract', () => {
  it('accepts the lifecycle partition keys', () => {
    const parsed = businessListResponseSchema.parse({
      items: [],
      total: 0,
      stats: { total: 10, uninvited: 2, pending: 3, activated: 4, disabled: 1 },
    });

    expect(parsed.stats.total).toBe(
      parsed.stats.uninvited +
        parsed.stats.pending +
        parsed.stats.activated +
        parsed.stats.disabled,
    );
  });
});
