import { HttpResponse, http } from 'msw';

import {
  createMockTokens,
  findMockUserByEmail,
  findMockUserByToken,
  toSessionUser,
} from '../fixtures/users';

const API = '*/api';

type LoginBody = {
  email?: unknown;
  password?: unknown;
};

type RefreshBody = {
  refreshToken?: unknown;
};

function unauthorized(message = 'Phiên đăng nhập không hợp lệ.') {
  return HttpResponse.json(
    {
      error: {
        code: 'UNAUTHORIZED',
        message,
      },
    },
    { status: 401 },
  );
}

export const authHandlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as LoginBody;

    if (typeof body.email !== 'string' || typeof body.password !== 'string') {
      return unauthorized('Email hoặc mật khẩu không đúng.');
    }

    const user = findMockUserByEmail(body.email);

    if (!user || user.password !== body.password) {
      return unauthorized('Email hoặc mật khẩu không đúng.');
    }

    if (!user.isActive) {
      return HttpResponse.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'Tài khoản đang chờ phê duyệt.',
          },
        },
        { status: 403 },
      );
    }

    return HttpResponse.json({
      data: {
        ...createMockTokens(user),
        user: toSessionUser(user),
      },
    });
  }),

  http.post(`${API}/auth/register`, async () => {
    return HttpResponse.json({ data: { status: 'pending' } }, { status: 202 });
  }),

  http.post(`${API}/auth/logout`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API}/auth/refresh`, async ({ request }) => {
    const body = (await request.json()) as RefreshBody;

    if (typeof body.refreshToken !== 'string') {
      return unauthorized();
    }

    const user = findMockUserByToken(body.refreshToken);

    if (!user || !user.isActive) {
      return unauthorized();
    }

    return HttpResponse.json({
      data: {
        ...createMockTokens(user),
        user: toSessionUser(user),
      },
    });
  }),

  http.get(`${API}/auth/me`, ({ request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return unauthorized();
    }

    const user = findMockUserByToken(token);

    if (!user || !user.isActive) {
      return unauthorized();
    }

    return HttpResponse.json({ data: toSessionUser(user) });
  }),
];
