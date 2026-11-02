import { NextResponse } from 'next/server';

import { z } from 'zod';

import { changePasswordSchema } from '@/features/profile/contracts';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession, requireAuthenticatedSession } from '@/lib/auth/session';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const session = requireAuthenticatedSession(await getSession());
    const body = changePasswordSchema.parse(
      await request.json().catch(() => null),
    );
    await serverFetch('/profile/change-password', {
      method: 'POST',
      token: session.accessToken,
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
