import { HttpResponse, http } from 'msw';

import type { ManagedUser } from '@/features/users/types';
import { buildClientPaginationMeta } from '@/lib/api/pagination';

import { mockUsers } from '../fixtures/users';

const API = '*/api';
const toManagedUser = (user: (typeof mockUsers)[number]): ManagedUser => {
  if (user.role === 'business') {
    throw new Error('Business users are not managed from this endpoint.');
  }
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    phone: user.phone,
    zoneIds: user.zoneIds,
    invitedAt: null,
    onboardedAt: null,
    lastLoginAt: null,
    invitationExpired: false,
    createdAt: new Date('2026-01-01T00:00:00.000Z').toISOString(),
  };
};
let users: ManagedUser[] = mockUsers
  .filter((user) => user.role !== 'business')
  .map(toManagedUser);

export const usersHandlers = [
  http.get(`${API}/users`, ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get('search')?.toLowerCase();
    const role = url.searchParams.get('role');
    const status = url.searchParams.get('status');
    const items = users.filter(
      (user) =>
        (!search ||
          `${user.fullName} ${user.email} ${user.phone ?? ''}`
            .toLowerCase()
            .includes(search)) &&
        (!role || role === 'all' || user.role === role) &&
        (!status || status === 'all' || user.status === status),
    );
    const total = items.length;
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get('limit')) || 20),
    );
    const skip = (page - 1) * limit;
    const paginatedItems = items.slice(skip, skip + limit);
    const pagination = buildClientPaginationMeta(total, { page, limit });

    return HttpResponse.json({
      data: {
        items: paginatedItems,
        total,
        stats: {
          total: users.length,
          invited: users.filter((user) => user.status === 'invited').length,
          active: users.filter((user) => user.status === 'active').length,
          disabled: users.filter((user) => user.status === 'disabled').length,
        },
      },
      meta: {
        pagination,
      },
    });
  }),
  http.post(`${API}/users`, async ({ request }) => {
    const body = (await request.json()) as {
      email: string;
      fullName: string;
      role: 'admin' | 'officer' | 'viewer' | 'data_entry';
      phone?: string;
    };
    const user = {
      id: Math.max(...users.map((item) => item.id), 0) + 1,
      email: body.email,
      fullName: body.fullName,
      role: body.role,
      status: 'invited' as const,
      phone: body.phone ?? null,
      zoneIds: [],
      invitedAt: new Date().toISOString(),
      onboardedAt: null,
      lastLoginAt: null,
      invitationExpired: false,
      createdAt: new Date().toISOString(),
    };
    users = [user, ...users];
    return HttpResponse.json({ data: user }, { status: 201 });
  }),
  http.patch(`${API}/users/:id`, async ({ params, request }) => {
    const id = Number(params.id);
    const body = (await request.json()) as {
      fullName: string;
      phone: string | null;
      role?: 'officer' | 'viewer' | 'data_entry';
    };
    const existing = users.find((user) => user.id === id);
    if (!existing) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Không tìm thấy người dùng.' } },
        { status: 404 },
      );
    }
    if (existing.role === 'admin' && body.role !== undefined) {
      return HttpResponse.json(
        {
          error: {
            code: 'CONFLICT',
            message: 'Không thể thay đổi vai trò của tài khoản quản trị viên.',
          },
        },
        { status: 409 },
      );
    }
    const updated = {
      ...existing,
      fullName: body.fullName,
      phone: body.phone,
      ...(body.role ? { role: body.role } : {}),
    };
    users = users.map((user) => (user.id === id ? updated : user));
    return HttpResponse.json({ data: updated });
  }),
  http.post(`${API}/users/:id/invitation`, ({ params }) =>
    HttpResponse.json({ data: { status: 'sent', userId: Number(params.id) } }),
  ),
  http.patch(`${API}/users/:id/disable`, ({ params }) => {
    const id = Number(params.id);
    users = users.map((user) =>
      user.id === id ? { ...user, status: 'disabled' as const } : user,
    );
    const user = users.find((item) => item.id === id);
    return user
      ? HttpResponse.json({ data: user })
      : HttpResponse.json(
          {
            error: { code: 'NOT_FOUND', message: 'Không tìm thấy người dùng.' },
          },
          { status: 404 },
        );
  }),
  http.patch(`${API}/users/:id/enable`, ({ params }) => {
    const id = Number(params.id);
    users = users.map((user) =>
      user.id === id ? { ...user, status: 'active' as const } : user,
    );
    const user = users.find((item) => item.id === id);
    return user
      ? HttpResponse.json({ data: user })
      : HttpResponse.json(
          {
            error: { code: 'NOT_FOUND', message: 'Không tìm thấy người dùng.' },
          },
          { status: 404 },
        );
  }),
];
