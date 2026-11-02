import { NextResponse } from 'next/server';

import {
  bulkInvitationRequestSchema,
  bulkInvitationResponseSchema,
} from '@/features/businesses/schemas';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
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
