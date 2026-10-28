import { HttpResponse, http } from 'msw';

import {
  type MockUser,
  findMockUserByToken,
  toProfileUser,
} from '../fixtures/users';

const API = '*/api';

type ProfileBody = {
  fullName?: unknown;
  phone?: unknown;
};

type PasswordBody = {
  currentPassword?: unknown;
  newPassword?: unknown;
};

function authenticated(request: Request): MockUser | null {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return null;
  }

  const user = findMockUserByToken(token);

  return user?.status === 'active' ? user : null;
}

function unauthorized() {
  return HttpResponse.json(
    { error: { code: 'UNAUTHORIZED', message: 'Phiên đăng nhập đã hết hạn.' } },
    { status: 401 },
  );
}

function forbidden() {
  return HttpResponse.json(
    {
      error: {
        code: 'FORBIDDEN',
        message: 'Tài khoản này chỉ có quyền đọc hồ sơ.',
      },
    },
    { status: 403 },
  );
}

export const profileHandlers = [
  http.get(`${API}/profile`, ({ request }) => {
    const user = authenticated(request);

    if (!user) {
      return unauthorized();
    }

    return HttpResponse.json({ data: { user: toProfileUser(user) } });
  }),

  http.patch(`${API}/profile`, async ({ request }) => {
    const user = authenticated(request);

    if (!user) {
      return unauthorized();
    }

    if (user.role === 'viewer') {
      return forbidden();
    }

    const body = (await request.json()) as ProfileBody;

    if (typeof body.fullName === 'string') {
      user.fullName = body.fullName;
    }

    if (typeof body.phone === 'string' || body.phone === null) {
      user.phone = body.phone;
    }

    return HttpResponse.json({ data: { user: toProfileUser(user) } });
  }),

  http.post(`${API}/profile/change-password`, async ({ request }) => {
    const user = authenticated(request);

    if (!user) {
      return unauthorized();
    }

    if (user.role === 'viewer') {
      return forbidden();
    }

    const body = (await request.json()) as PasswordBody;

    if (body.currentPassword !== user.password) {
      return HttpResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Mật khẩu hiện tại không đúng.',
            details: {
              issues: [
                {
                  path: 'currentPassword',
                  message: 'Mật khẩu hiện tại không đúng.',
                },
              ],
            },
          },
        },
        { status: 400 },
      );
    }

    if (typeof body.newPassword === 'string') {
      user.password = body.newPassword;
    }

    return new HttpResponse(null, { status: 204 });
  }),
];
