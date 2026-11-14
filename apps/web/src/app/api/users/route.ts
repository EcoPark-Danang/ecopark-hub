import { NextResponse } from 'next/server';

import {
  createUserInputSchema,
  createUserResponseSchema,
  userListResponseSchema,
} from '@/features/users/schemas';
import {
  authenticatedFetch,
  authenticatedFetchPaginated,
} from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(request: Request) {
  try {
    const { data, pagination, meta } = await authenticatedFetchPaginated(
      `/users${new URL(request.url).search}`,
      {
        schema: userListResponseSchema,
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
export async function POST(request: Request) {
  try {
    const body = createUserInputSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await authenticatedFetch('/users', {
      method: 'POST',
      body,
      schema: createUserResponseSchema,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
