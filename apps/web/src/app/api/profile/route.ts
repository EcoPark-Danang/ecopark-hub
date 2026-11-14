import { NextResponse } from 'next/server';

import {
  profileResultSchema,
  profileUpdateRequestSchema,
} from '@/features/profile/contracts';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(): Promise<NextResponse> {
  try {
    const data = await authenticatedFetch('/profile', {
      schema: profileResultSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const body = profileUpdateRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await authenticatedFetch('/profile', {
      method: 'PATCH',
      body,
      schema: profileResultSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
