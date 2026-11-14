import { NextResponse } from 'next/server';

import { z } from 'zod';

import { resetPassword } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { assertSameOrigin } from '@/lib/security/origin';

const resetRequestSchema = z.object({
  token: z.string().min(40),
  password: z.string().min(8),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const input = resetRequestSchema.parse(
      await request.json().catch(() => null),
    );
    await resetPassword(input.token, input.password);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
