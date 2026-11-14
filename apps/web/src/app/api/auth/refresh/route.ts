import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import { refreshAuthSession } from '@/features/auth/server';
import { ApiError } from '@/lib/api/errors';
import { errorResponse } from '@/lib/api/to-error-response';
import { safeNext } from '@/lib/auth/safe-next';
import { assertSameOrigin } from '@/lib/security/origin';
import { roleHome } from '@/types/role';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const data = await refreshAuthSession();
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = safeNext(request.nextUrl.searchParams.get('next'));

  try {
    assertSameOrigin(request);
    const { user } = await refreshAuthSession();
    const destination = next ?? roleHome(user.role);

    return NextResponse.redirect(new URL(destination, request.url), {
      status: 307,
    });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) {
      return errorResponse(error);
    }

    const loginUrl = new URL('/dang-nhap', request.url);

    if (next) {
      loginUrl.searchParams.set('next', next);
    }

    return NextResponse.redirect(loginUrl, {
      status: 302,
    });
  }
}
