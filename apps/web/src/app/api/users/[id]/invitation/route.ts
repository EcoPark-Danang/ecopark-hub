import { NextResponse } from 'next/server';

import { userInvitationResponseSchema } from '@/features/users/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession } from '@/lib/auth/session';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const current = await getSession();
    if (current.status !== 'authenticated' || current.user.role !== 'admin')
      throw new ApiError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Bạn không có quyền.',
      });
    const { id } = await context.params;
    const data = await serverFetch(`/users/${id}/invitation`, {
      method: 'POST',
      token: current.accessToken,
      schema: userInvitationResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
