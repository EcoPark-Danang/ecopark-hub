import { HttpResponse, http } from 'msw';

import {
  createMockTokens,
  findMockUserByEmail,
  findMockUserByTaxCode,
  findMockUserByToken,
  roleFixture,
  toSessionUser,
} from '../fixtures/users';

const API = '*/api';

type LoginBody = {
  type?: unknown;
  email?: unknown;
  taxCode?: unknown;
  password?: unknown;
};

type RefreshBody = {
  refreshToken?: unknown;
};

type ActivationBody = {
  token?: unknown;
  password?: unknown;
};

export const MOCK_ACTIVATION_TOKEN =
  'aJbdp3Tb_mmfq1jURS1LsNj4GpHL5DeOJqMkxGX60Bg';
const MOCK_ACTIVATION_TOKEN_PREFIX = 'mock-activation-token-';

const mockActivationUser = roleFixture('business');

export function isValidMockActivationToken(token: string): boolean {
  return (
    token === MOCK_ACTIVATION_TOKEN ||
    token.startsWith(MOCK_ACTIVATION_TOKEN_PREFIX)
  );
}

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
  http.get(`${API}/auth/activation/:token`, ({ params }) => {
    if (!isValidMockActivationToken(String(params.token))) {
      return HttpResponse.json(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Liên kết kích hoạt không hợp lệ.',
          },
        },
        { status: 404 },
      );
    }

    return HttpResponse.json({
      data: {
        status: 'valid',
        accountType: 'business',
        maskedEmail: 'b***@ecopark.local',
      },
    });
  }),

  http.post(`${API}/auth/activation`, async ({ request }) => {
    const body = (await request.json()) as ActivationBody;

    if (
      typeof body.token !== 'string' ||
      !isValidMockActivationToken(body.token) ||
      typeof body.password !== 'string' ||
      body.password.length === 0
    ) {
      return HttpResponse.json(
        {
          error: {
            code: 'INVALID_TOKEN',
            message: 'Liên kết kích hoạt không hợp lệ.',
          },
        },
        { status: 400 },
      );
    }

    return HttpResponse.json({
      data: {
        ...createMockTokens(mockActivationUser),
        user: toSessionUser(mockActivationUser),
      },
    });
  }),

  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as LoginBody;

    if (typeof body.password !== 'string') {
      return unauthorized('Email hoặc mật khẩu không đúng.');
    }

    const user =
      body.type === 'business' && typeof body.taxCode === 'string'
        ? findMockUserByTaxCode(body.taxCode)
        : body.type === 'staff' && typeof body.email === 'string'
          ? findMockUserByEmail(body.email)
          : undefined;

    if (!user || user.password !== body.password) {
      return unauthorized('Email hoặc mật khẩu không đúng.');
    }

    if (user.status !== 'active') {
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

  http.post(`${API}/auth/logout`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API}/auth/refresh`, async ({ request }) => {
    const body = (await request.json()) as RefreshBody;

    if (typeof body.refreshToken !== 'string') {
      return unauthorized();
    }

    const user = findMockUserByToken(body.refreshToken);

    if (!user || user.status !== 'active') {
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

    if (token === 'throttled-token') {
      return HttpResponse.json(
        {
          statusCode: 429,
          message: 'ThrottlerException: Too Many Requests',
        },
        { status: 429, headers: { 'Retry-After': '5' } },
      );
    }

    if (!token) {
      return unauthorized();
    }

    const user = findMockUserByToken(token);

    if (!user || user.status !== 'active') {
      return unauthorized();
    }

    return HttpResponse.json({ data: toSessionUser(user) });
  }),
];
