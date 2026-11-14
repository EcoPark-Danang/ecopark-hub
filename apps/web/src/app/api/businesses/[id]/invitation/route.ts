import { NextResponse } from 'next/server';

import { BUSINESS_MESSAGES } from '@/features/businesses/messages';
import { sendInvitationResponseSchema } from '@/features/businesses/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(
  _request: Request,
  props: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const params = await props.params;
    const businessId = Number(params.id);

    if (!businessId || isNaN(businessId)) {
      throw new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: BUSINESS_MESSAGES.api.invalidId,
      });
    }

    const data = await authenticatedFetch(
      `/businesses/${businessId}/invitation`,
      {
        method: 'POST',
        schema: sendInvitationResponseSchema,
      },
    );

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
