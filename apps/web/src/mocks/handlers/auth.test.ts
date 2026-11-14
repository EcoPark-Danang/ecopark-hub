import { describe, expect, it } from 'vitest';

import { ERROR_CODES } from '@ecopark-hub/api-contract';

import { isValidMockActivationToken } from './auth';

const BASE = 'http://localhost:3000/api';
const ACTIVATION_TOKEN = 'aJbdp3Tb_mmfq1jURS1LsNj4GpHL5DeOJqMkxGX60Bg';

describe('mock auth handlers', () => {
  it('accepts the sample token and mock activation token prefix', () => {
    expect(isValidMockActivationToken(ACTIVATION_TOKEN)).toBe(true);
    expect(isValidMockActivationToken('mock-activation-token-demo')).toBe(true);
    expect(isValidMockActivationToken('expired-token')).toBe(false);
  });

  it('logs in a seeded user', async () => {
    const response = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'staff',
        email: 'admin@ecopark.local',
        password: 'Admin@12345',
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: {
        accessToken: expect.stringMatching(/^mock-access-1\./),
        user: { email: 'admin@ecopark.local', role: 'admin' },
      },
    });
  });

  it('rejects a wrong password without leaking the account', async () => {
    const response = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'staff',
        email: 'admin@ecopark.local',
        password: 'wrong-password',
      }),
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Email hoặc mật khẩu không đúng.',
      },
    });
  });

  it('rejects a refresh request without a body', async () => {
    const response = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: ERROR_CODES.UNAUTHORIZED },
    });
  });

  it('previews the local activation token as valid', async () => {
    const response = await fetch(`${BASE}/auth/activation/${ACTIVATION_TOKEN}`);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      data: {
        status: 'valid',
        accountType: 'business',
        maskedEmail: 'b***@ecopark.local',
        recipient: {
          kind: 'business',
          name: 'Công ty TNHH Minh Phát',
          taxCode: '0401234567',
        },
      },
    });
  });

  it('activates the local mock account with the sample token', async () => {
    const response = await fetch(`${BASE}/auth/activation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: ACTIVATION_TOKEN,
        password: 'NewPassword@123',
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: {
        accessToken: expect.stringMatching(/^mock-access-4\./),
        refreshToken: 'mock-refresh-4',
        user: { email: 'business@ecopark.local', role: 'business' },
      },
    });
  });

  it('keeps unknown activation tokens invalid', async () => {
    const response = await fetch(`${BASE}/auth/activation/unknown-token`);

    expect(response.status).toBe(404);
  });

  it('uses the canonical token error for an invalid activation submission', async () => {
    const response = await fetch(`${BASE}/auth/activation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: 'invalid-token',
        password: 'NewPassword@123',
      }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: ERROR_CODES.TOKEN_INVALID },
    });
  });

  it('matches live login behavior for an inactive account', async () => {
    const response = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'staff',
        email: 'disabled@ecopark.local',
        password: 'Disabled@12345',
      }),
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'INVALID_CREDENTIALS' },
    });
  });

  it('returns the canonical error for an invalid password reset token', async () => {
    const response = await fetch(`${BASE}/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: 'invalid-reset-token',
        password: 'NewPassword@123',
      }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'TOKEN_INVALID' },
    });
  });

  it('returns retry metadata for a throttled session request', async () => {
    const response = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: 'Bearer throttled-token' },
    });

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('5');
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'RATE_LIMITED',
        details: { retryAfterSeconds: 5 },
      },
    });
  });

  it('previews and confirms a mock password reset token', async () => {
    const token = 'mock-reset-token-123456789012345678901234567890123';
    const previewResponse = await fetch(`${BASE}/auth/password-reset/${token}`);

    expect(previewResponse.status).toBe(200);
    await expect(previewResponse.json()).resolves.toEqual({
      data: { status: 'valid' },
    });

    const confirmResponse = await fetch(`${BASE}/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password: 'NewPassword@123' }),
    });

    expect(confirmResponse.status).toBe(204);
  });
});
