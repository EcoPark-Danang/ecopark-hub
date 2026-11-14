import { NextResponse } from 'next/server';

import { z } from 'zod';

import { changePasswordSchema } from '@/features/profile/contracts';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = changePasswordSchema.parse(
      await request.json().catch(() => null),
    );
    await authenticatedFetch('/profile/change-password', {
      method: 'POST',
      body: {
        currentPassword: body.currentPassword,
        newPassword: body.newPassword,
        confirmPassword: body.confirmPassword,
      },
      schema: z.unknown(),
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
