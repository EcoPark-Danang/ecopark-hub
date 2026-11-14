import { NextResponse } from 'next/server';

import { logoutAuthSession } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { readAccessToken } from '@/lib/auth/cookies';
import { assertSameOrigin } from '@/lib/security/origin';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const accessToken = await readAccessToken();
    await logoutAuthSession(accessToken);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
