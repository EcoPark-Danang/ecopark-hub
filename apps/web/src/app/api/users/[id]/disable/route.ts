import { NextResponse } from 'next/server';

import { createUserResponseSchema } from '@/features/users/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const current = requireAuthenticatedSession(await getSession());
    if (current.user.role !== 'admin')
      throw new ApiError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Bạn không có quyền.',
      });
    const { id } = await context.params;
    const data = await serverFetch(`/users/${id}/disable`, {
      method: 'PATCH',
      token: current.accessToken,
      schema: createUserResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
