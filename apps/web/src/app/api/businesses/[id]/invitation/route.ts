import { NextResponse } from 'next/server';

import { sendInvitationResponseSchema } from '@/features/businesses/schemas';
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

export async function POST(
  _request: Request,
  props: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const session = await authenticatedSession();
    const params = await props.params;
    const businessId = Number(params.id);

    if (!businessId || isNaN(businessId)) {
      throw new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Mã doanh nghiệp không hợp lệ.',
      });
    }

    const data = await serverFetch(`/businesses/${businessId}/invitation`, {
      method: 'POST',
      token: session.accessToken,
      schema: sendInvitationResponseSchema,
    });

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
