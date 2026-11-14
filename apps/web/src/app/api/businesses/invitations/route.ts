import { NextResponse } from 'next/server';

import {
  bulkInvitationRequestSchema,
  bulkInvitationResponseSchema,
} from '@/features/businesses/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const rawBody = await request.json().catch(() => null);
    const body = bulkInvitationRequestSchema.parse(rawBody);

    const data = await authenticatedFetch('/businesses/invitations', {
      method: 'POST',
      body,
      schema: bulkInvitationResponseSchema,
    });

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
