import { NextResponse } from 'next/server';

import { BUSINESS_MESSAGES } from '@/features/businesses/messages';
import {
  type SendInvitationRequest,
  sendInvitationRequestSchema,
  sendInvitationResponseSchema,
} from '@/features/businesses/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';
import { errorResponse } from '@/lib/api/to-error-response';

async function readInvitationBody(
  request: Request,
): Promise<SendInvitationRequest | undefined> {
  const text = await request.text();
  if (!text) return undefined;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  const parsed = sendInvitationRequestSchema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: BUSINESS_MESSAGES.validation.emailInvalid,
      details: {
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }
  return parsed.data;
}

export async function POST(
  request: Request,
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

    const body = await readInvitationBody(request);
    const data = await authenticatedFetch(
      `/businesses/${businessId}/invitation`,
      {
        method: 'POST',
        ...(body === undefined ? {} : { body }),
        schema: sendInvitationResponseSchema,
      },
    );

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
