import { describe, expect, it } from 'vitest';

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
        code: 'UNAUTHORIZED',
        message: 'Email hoặc mật khẩu không đúng.',
      },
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
});
