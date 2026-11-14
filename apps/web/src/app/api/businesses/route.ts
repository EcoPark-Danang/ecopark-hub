import { NextResponse } from 'next/server';

import {
  businessListResponseSchema,
  createBusinessInputSchema,
  createBusinessResponseSchema,
} from '@/features/businesses/schemas';
import {
  authenticatedFetch,
  authenticatedFetchPaginated,
} from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const url = new URL(request.url);
    const queryString = url.search;

    const { data, pagination, meta } = await authenticatedFetchPaginated(
      `/businesses${queryString}`,
      {
        method: 'GET',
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
    const rawBody = await request.json().catch(() => null);
    const body = createBusinessInputSchema.parse(rawBody);

    const data = await authenticatedFetch('/businesses', {
      method: 'POST',
      body,
      schema: createBusinessResponseSchema,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
