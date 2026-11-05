import { describe, expect, it } from 'vitest';

import { LoggerContextStore } from './logger.context.js';

describe('LoggerContextStore', () => {
  it('keeps one request ID while adding safe actor metadata', () => {
    const store = new LoggerContextStore();

    store.run({ requestId: 'request-123' }, () => {
      expect(store.get()).toEqual({ requestId: 'request-123' });
      store.update({ actorId: 7, role: 'admin', businessId: 9 });
      expect(store.get()).toEqual({
        requestId: 'request-123',
        actorId: 7,
        role: 'admin',
        businessId: 9,
      });
    });

    expect(store.get()).toBeUndefined();
  });
});
