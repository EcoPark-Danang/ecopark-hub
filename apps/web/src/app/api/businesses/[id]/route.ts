import { NextResponse } from 'next/server';

import { BUSINESS_MESSAGES } from '@/features/businesses/messages';
import {
  businessMutationResponseSchema,
  deleteBusinessResponseSchema,
  updateBusinessInputSchema,
} from '@/features/businesses/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

type RouteContext = { params: Promise<{ id: string }> };

function parseBusinessId(id: string): number {
  const businessId = Number(id);
  if (!Number.isInteger(businessId) || businessId < 1) {
    throw new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: BUSINESS_MESSAGES.api.invalidId,
    });
  }
  return businessId;
}

async function getAuthorizedMutationSession(allowedRoles: readonly string[]) {
  const session = requireAuthenticatedSession(await getSession());
  return allowedRoles.includes(session.user.role) ? session : null;
}

export async function PATCH(
  request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const session = await getAuthorizedMutationSession(['admin', 'data_entry']);
    if (!session) {
      return NextResponse.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: BUSINESS_MESSAGES.api.forbidden,
          },
        },
        { status: 403 },
      );
    }

    const { id } = await props.params;
    const businessId = parseBusinessId(id);
    const body = updateBusinessInputSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await serverFetch(`/businesses/${businessId}`, {
      method: 'PATCH',
      body,
      token: session.accessToken,
      schema: businessMutationResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const session = await getAuthorizedMutationSession(['admin']);
    if (!session) {
      return NextResponse.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: BUSINESS_MESSAGES.api.forbidden,
          },
        },
        { status: 403 },
      );
    }

    const { id } = await props.params;
    const businessId = parseBusinessId(id);
    const data = await serverFetch(`/businesses/${businessId}`, {
      method: 'DELETE',
      token: session.accessToken,
      schema: deleteBusinessResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
