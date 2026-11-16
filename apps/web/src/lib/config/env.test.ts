import { afterEach, describe, expect, it, vi } from 'vitest';

import { getServerEnv } from './env';

describe('getServerEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('allows equal cookie lifetimes outside production for local expiry tests', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('AUTH_ACCESS_COOKIE_MAX_AGE', '10');
    vi.stubEnv('AUTH_REFRESH_COOKIE_MAX_AGE', '10');

    expect(getServerEnv()).toMatchObject({
      AUTH_ACCESS_COOKIE_MAX_AGE: 10,
      AUTH_REFRESH_COOKIE_MAX_AGE: 10,
    });
  });

  it('rejects a refresh lifetime that is not longer in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('API_INTERNAL_URL', 'https://api.example.com/api');
    vi.stubEnv('WEB_ORIGIN', 'https://app.example.com');
    vi.stubEnv('AUTH_ACCESS_COOKIE_MAX_AGE', '300');
    vi.stubEnv('AUTH_REFRESH_COOKIE_MAX_AGE', '300');

    expect(() => getServerEnv()).toThrow(
      'AUTH_REFRESH_COOKIE_MAX_AGE must be greater than AUTH_ACCESS_COOKIE_MAX_AGE in production',
    );
  });

  it('allows a longer refresh lifetime in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('API_INTERNAL_URL', 'https://api.example.com/api');
    vi.stubEnv('WEB_ORIGIN', 'https://app.example.com');
    vi.stubEnv('AUTH_ACCESS_COOKIE_MAX_AGE', '300');
    vi.stubEnv('AUTH_REFRESH_COOKIE_MAX_AGE', '604800');

    expect(getServerEnv()).toMatchObject({
      AUTH_ACCESS_COOKIE_MAX_AGE: 300,
      AUTH_REFRESH_COOKIE_MAX_AGE: 604800,
    });
  });
});
