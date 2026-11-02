import { NextResponse } from 'next/server';

import {
  businessListResponseSchema,
  createBusinessInputSchema,
  createBusinessResponseSchema,
} from '@/features/businesses/schemas';
import { serverFetch, serverFetchPaginated } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
    const url = new URL(request.url);
    const queryString = url.search;

    const { data, pagination, meta } = await serverFetchPaginated(
      `/businesses${queryString}`,
      {
        method: 'GET',
        token: session.accessToken,
        schema: businessListResponseSchema,
      },
    );

    return NextResponse.json({
      data,
      meta: {
        ...meta,
        pagination,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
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
