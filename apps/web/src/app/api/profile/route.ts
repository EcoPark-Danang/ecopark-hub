import { NextResponse } from 'next/server';

import {
  profileResultSchema,
  profileUpdateRequestSchema,
} from '@/features/profile/contracts';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession } from '@/lib/auth/session';

async function authenticatedSession() {
  const session = await getSession();
  if (session.status !== 'authenticated') {
    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Bạn cần đăng nhập để tiếp tục.',
    });
  }
  return session;
}

export async function GET(): Promise<NextResponse> {
  try {
    const session = await authenticatedSession();
    const data = await serverFetch('/profile', {
      token: session.accessToken,
      schema: profileResultSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const session = await authenticatedSession();
    const body = profileUpdateRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await serverFetch('/profile', {
      method: 'PATCH',
      token: session.accessToken,
      body,
      schema: profileResultSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
