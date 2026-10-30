import { describe, expect, it, vi } from 'vitest';

import { JwtAuthGuard } from './jwt-auth.guard.js';

function contextWithAuthorization(authorization: string) {
  const request: { headers: { authorization: string }; user?: unknown } = {
    headers: { authorization },
  };
  return {
    request,
    context: {
      switchToHttp: () => ({ getRequest: () => request }),
    } as never,
  };
}

describe('JwtAuthGuard', () => {
  it('rejects a signed token whose database session is revoked', async () => {
    const { context } = contextWithAuthorization('Bearer signed-token');
    const jwt = {
      verifyAsync: vi
        .fn()
        .mockResolvedValue({ sub: 7, sid: 12, role: 'admin' }),
    };
    const sessions = { verify: vi.fn().mockResolvedValue(null) };
    const guard = new JwtAuthGuard(jwt as never, sessions as never);

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      status: 401,
    });
    expect(sessions.verify).toHaveBeenCalledOnce();
  });

  it('attaches the current active principal from the database', async () => {
    const { context, request } = contextWithAuthorization(
      'Bearer signed-token',
    );
    const jwt = {
      verifyAsync: vi
        .fn()
        .mockResolvedValue({ sub: 7, sid: 12, role: 'admin' }),
    };
    const sessions = {
      verify: vi.fn().mockResolvedValue({
        id: 7,
        role: 'admin',
        status: 'active',
        businessId: null,
      }),
    };
    const guard = new JwtAuthGuard(jwt as never, sessions as never);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      id: 7,
      sub: 7,
      role: 'admin',
      status: 'active',
      businessId: null,
    });
  });
});
