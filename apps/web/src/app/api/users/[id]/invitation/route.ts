import { NextResponse } from 'next/server';

import { userInvitationResponseSchema } from '@/features/users/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await authenticatedFetch(`/users/${id}/invitation`, {
      method: 'POST',
      schema: userInvitationResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
