import { describe, expect, it } from 'vitest';

const BASE = 'http://localhost:3000/api';
const ADMIN_TOKEN = 'Bearer mock-access-1';

describe('mock profile handlers', () => {
  it('returns the authenticated profile', async () => {
    const response = await fetch(`${BASE}/profile`, {
      headers: { Authorization: ADMIN_TOKEN },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: { user: { email: 'admin@ecopark.local' } },
    });
  });

  it('rejects profile reads without a token', async () => {
    const response = await fetch(`${BASE}/profile`);

    expect(response.status).toBe(401);
  });

  it('updates the full name and phone number', async () => {
    const response = await fetch(`${BASE}/profile`, {
      method: 'PATCH',
      headers: {
        Authorization: ADMIN_TOKEN,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: 'Quản trị viên cập nhật',
        phone: '0909999999',
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: {
        user: { fullName: 'Quản trị viên cập nhật', phone: '0909999999' },
      },
    });
  });
});
