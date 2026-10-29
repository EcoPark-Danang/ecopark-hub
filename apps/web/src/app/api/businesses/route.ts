import { NextResponse } from 'next/server';

import {
  businessListResponseSchema,
  createBusinessInputSchema,
  createBusinessResponseSchema,
} from '@/features/businesses/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession } from '@/lib/auth/session';

async function authenticatedSession() {
  const session = await getSession();
  if (session.status !== 'authenticated') {
    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Bạn cần đăng nhập để tiếp tục.',
    });
  }
  return session;
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const session = await authenticatedSession();
    const url = new URL(request.url);
    const queryString = url.search;

    const data = await serverFetch(`/businesses${queryString}`, {
      method: 'GET',
      token: session.accessToken,
      schema: businessListResponseSchema,
    });

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = await authenticatedSession();
    const rawBody = await request.json().catch(() => null);
    const body = createBusinessInputSchema.parse(rawBody);

    const data = await serverFetch('/businesses', {
      method: 'POST',
      body,
      token: session.accessToken,
      schema: createBusinessResponseSchema,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
