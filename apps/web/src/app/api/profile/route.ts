import { NextResponse } from 'next/server';

import {
  profileResultSchema,
  profileUpdateRequestSchema,
} from '@/features/profile/contracts';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function GET(): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
    const data = await serverFetch('/profile', {
      token: session.accessToken,
      schema: profileResultSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
    const body = profileUpdateRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await serverFetch('/profile', {
      method: 'PATCH',
      token: session.accessToken,
      body,
      schema: profileResultSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
