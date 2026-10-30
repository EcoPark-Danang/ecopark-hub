import { NextResponse } from 'next/server';

import {
  createUserInputSchema,
  createUserResponseSchema,
  userListResponseSchema,
} from '@/features/users/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch, serverFetchPaginated } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

async function adminSession() {
  const current = requireAuthenticatedSession(await getSession());
  if (current.user.role !== 'admin')
    throw new ApiError({
      status: 403,
      code: 'FORBIDDEN',
      message: 'Bạn không có quyền quản lý người dùng.',
    });
  return current;
}
export async function GET(request: Request) {
  try {
    const current = await adminSession();
    const { data, pagination, meta } = await serverFetchPaginated(
      `/users${new URL(request.url).search}`,
      {
        token: current.accessToken,
        schema: userListResponseSchema,
      },
    );
    return NextResponse.json({
      data,
      meta: {
        ...meta,
        pagination,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const current = await adminSession();
    const body = createUserInputSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await serverFetch('/users', {
      method: 'POST',
      body,
      token: current.accessToken,
      schema: createUserResponseSchema,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
