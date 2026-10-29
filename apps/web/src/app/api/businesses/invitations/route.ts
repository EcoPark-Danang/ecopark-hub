import { NextResponse } from 'next/server';

import {
  bulkInvitationRequestSchema,
  bulkInvitationResponseSchema,
} from '@/features/businesses/schemas';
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

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = await authenticatedSession();
    const rawBody = await request.json().catch(() => null);
    const body = bulkInvitationRequestSchema.parse(rawBody);

    const data = await serverFetch('/businesses/invitations', {
      method: 'POST',
      body,
      token: session.accessToken,
      schema: bulkInvitationResponseSchema,
    });

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
