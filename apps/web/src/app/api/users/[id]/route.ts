import { NextResponse } from 'next/server';

import {
  updateUserInputSchema,
  updateUserResponseSchema,
} from '@/features/users/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function PATCH(
  request: Request,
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
    const data = await serverFetch(`/users/${id}`, {
      method: 'PATCH',
      body: updateUserInputSchema.parse(await request.json().catch(() => null)),
      token: current.accessToken,
      schema: updateUserResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
