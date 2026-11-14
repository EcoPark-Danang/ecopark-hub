import { NextResponse } from 'next/server';

import { createUserResponseSchema } from '@/features/users/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await authenticatedFetch(`/users/${id}/disable`, {
      method: 'PATCH',
      schema: createUserResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
