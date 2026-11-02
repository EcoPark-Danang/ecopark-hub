import { NextResponse } from 'next/server';

import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function GET(): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());

    return NextResponse.json({ data: { user: session.user } });
  } catch (error) {
    return errorResponse(error);
  }
}
