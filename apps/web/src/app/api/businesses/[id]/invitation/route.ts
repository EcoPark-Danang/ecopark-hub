import { NextResponse } from 'next/server';

import { BUSINESS_MESSAGES } from '@/features/businesses/messages';
import { sendInvitationResponseSchema } from '@/features/businesses/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function POST(
  _request: Request,
  props: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
    const params = await props.params;
    const businessId = Number(params.id);

    if (!businessId || isNaN(businessId)) {
      throw new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: BUSINESS_MESSAGES.api.invalidId,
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
