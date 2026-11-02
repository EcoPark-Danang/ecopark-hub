import { describe, expect, it } from 'vitest';

const BASE = 'http://localhost:3000/api';

describe('mock auth handlers', () => {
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
});
