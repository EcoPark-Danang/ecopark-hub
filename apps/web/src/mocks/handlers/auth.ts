import { HttpResponse, http } from 'msw';

import { ERROR_CATALOG, ERROR_CODES } from '@ecopark-hub/api-contract';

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

type PasswordResetBody = {
  token?: unknown;
  password?: unknown;
};

const MOCK_PASSWORD_RESET_TOKEN_PREFIX = 'mock-reset-token-';

function isValidMockPasswordResetToken(token: string): boolean {
  return token.startsWith(MOCK_PASSWORD_RESET_TOKEN_PREFIX);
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
        recipient: {
          kind: 'business',
          name: mockActivationUser.businessName ?? mockActivationUser.fullName,
          taxCode: mockActivationUser.taxCode ?? '',
        },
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
            code: ERROR_CODES.TOKEN_INVALID,
            message: ERROR_CATALOG.TOKEN_INVALID.message,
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
      return HttpResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Email hoặc mật khẩu không đúng.',
          },
        },
        { status: 401 },
      );
    }

    const user =
      body.type === 'business' && typeof body.taxCode === 'string'
        ? findMockUserByTaxCode(body.taxCode)
        : body.type === 'staff' && typeof body.email === 'string'
          ? findMockUserByEmail(body.email)
          : undefined;

    if (!user || user.password !== body.password) {
      return HttpResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Email hoặc mật khẩu không đúng.',
          },
        },
        { status: 401 },
      );
    }

    if (user.status !== 'active') {
      return HttpResponse.json(
        {
          error: {
            code: ERROR_CODES.INVALID_CREDENTIALS,
            message: ERROR_CATALOG.INVALID_CREDENTIALS.message,
          },
        },
        { status: 401 },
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
    const body = (await request.json().catch(() => null)) as RefreshBody | null;

    if (!body || typeof body.refreshToken !== 'string') {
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
          error: {
            code: 'RATE_LIMITED',
            message: 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.',
            details: { retryAfterSeconds: 5 },
          },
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

  http.get(`${API}/auth/password-reset/:token`, ({ params }) => {
    const token = String(params.token);

    return HttpResponse.json({
      data: {
        status: isValidMockPasswordResetToken(token) ? 'valid' : 'invalid',
      },
    });
  }),

  http.post(`${API}/auth/password-reset`, async ({ request }) => {
    const body = (await request.json()) as PasswordResetBody;
    const token = typeof body.token === 'string' ? body.token : '';

    if (!isValidMockPasswordResetToken(token)) {
      return HttpResponse.json(
        {
          error: {
            code: 'TOKEN_INVALID',
            message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
          },
        },
        { status: 400 },
      );
    }

    return new HttpResponse(null, { status: 204 });
  }),
];
