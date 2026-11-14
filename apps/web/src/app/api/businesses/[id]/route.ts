import { NextResponse } from 'next/server';

import { BUSINESS_MESSAGES } from '@/features/businesses/messages';
import {
  businessMutationResponseSchema,
  deleteBusinessResponseSchema,
  updateBusinessInputSchema,
} from '@/features/businesses/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';
import { errorResponse } from '@/lib/api/to-error-response';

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

export async function PATCH(
  request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const { id } = await props.params;
    const businessId = parseBusinessId(id);
    const body = updateBusinessInputSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await authenticatedFetch(`/businesses/${businessId}`, {
      method: 'PATCH',
      body,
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
    const { id } = await props.params;
    const businessId = parseBusinessId(id);
    const data = await authenticatedFetch(`/businesses/${businessId}`, {
      method: 'DELETE',
      schema: deleteBusinessResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
