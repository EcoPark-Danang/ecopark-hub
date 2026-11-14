import { describe, expect, it, vi } from 'vitest';

import { getRequestId, normalizeRequestId } from './request-id';

const { headersMock } = vi.hoisted(() => ({ headersMock: vi.fn() }));

vi.mock('next/headers', () => ({
  headers: headersMock,
}));

describe('normalizeRequestId', () => {
  it('preserves an API-safe request ID', () => {
    expect(normalizeRequestId('req-123:abc_9.1')).toBe('req-123:abc_9.1');
  });

  it.each([undefined, null, '', 'a'.repeat(129), 'req,other', 'req\nother'])(
    'replaces unsafe value %j with a UUID',
    (value) => {
      const requestId = normalizeRequestId(value);

      expect(requestId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    },
  );
});

describe('getRequestId', () => {
  it('normalizes the request-scoped Next header', async () => {
    headersMock.mockResolvedValueOnce(
      new Headers({ 'x-request-id': 'incoming-123' }),
    );

    await expect(getRequestId()).resolves.toBe('incoming-123');
  });

  it('generates an ID when no request context exists', async () => {
    headersMock.mockRejectedValueOnce(new Error('outside request context'));

    await expect(getRequestId()).resolves.toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
