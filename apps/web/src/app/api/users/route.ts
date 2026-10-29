import { NextResponse } from 'next/server';

import {
  createUserInputSchema,
  createUserResponseSchema,
  userListResponseSchema,
} from '@/features/users/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession } from '@/lib/auth/session';

async function session() {
  const result = await getSession();
  if (result.status !== 'authenticated' || result.user.role !== 'admin')
    throw new ApiError({
      status: 403,
      code: 'FORBIDDEN',
      message: 'Bạn không có quyền quản lý người dùng.',
    });
  return result;
}
export async function GET(request: Request) {
  try {
    const current = await session();
    const data = await serverFetch(`/users${new URL(request.url).search}`, {
      token: current.accessToken,
      schema: userListResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const current = await session();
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
