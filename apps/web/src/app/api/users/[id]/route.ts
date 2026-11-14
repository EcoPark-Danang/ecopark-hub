import { NextResponse } from 'next/server';

import {
  updateUserInputSchema,
  updateUserResponseSchema,
} from '@/features/users/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await authenticatedFetch(`/users/${id}`, {
      method: 'PATCH',
      body: updateUserInputSchema.parse(await request.json().catch(() => null)),
      schema: updateUserResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
