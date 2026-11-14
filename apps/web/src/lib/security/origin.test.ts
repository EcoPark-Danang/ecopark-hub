import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { assertSameOrigin } from './origin';

describe('assertSameOrigin', () => {
  it('allows an exact configured Origin', () => {
    vi.stubEnv('WEB_ORIGIN', 'http://localhost:3001');

    expect(() =>
      assertSameOrigin(
        new Request('http://localhost:3001/api/profile', {
          headers: { Origin: 'http://localhost:3001' },
        }),
      ),
    ).not.toThrow();
  });

  it('falls back to a same-origin Referer when Origin is absent', () => {
    vi.stubEnv('WEB_ORIGIN', 'http://localhost:3001');

    expect(() =>
      assertSameOrigin(
        new Request('http://localhost:3001/api/profile', {
          headers: { Referer: 'http://localhost:3001/dang-nhap' },
        }),
      ),
    ).not.toThrow();
  });

  it.each([
    new Request('http://localhost:3001/api/profile'),
    new Request('http://localhost:3001/api/profile', {
      headers: { Origin: 'https://evil.example' },
    }),
    new Request('http://localhost:3001/api/profile', {
      headers: { Referer: 'https://evil.example/form' },
    }),
  ])('rejects missing or mismatched origin metadata', (request) => {
    vi.stubEnv('WEB_ORIGIN', 'http://localhost:3001');

    expect(() => assertSameOrigin(request)).toThrow(ApiError);
    expect(() => assertSameOrigin(request)).toThrowError(
      expect.objectContaining({ status: 403, code: 'FORBIDDEN' }),
    );
  });
});
