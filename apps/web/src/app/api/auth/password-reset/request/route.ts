import { NextResponse } from 'next/server';

import { forgotPasswordSchema } from '@/features/auth/contracts';
import { requestPasswordReset } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { assertSameOrigin } from '@/lib/security/origin';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const input = forgotPasswordSchema.parse(
      await request.json().catch(() => null),
    );
    await requestPasswordReset(input);
    return NextResponse.json({ data: { status: 'accepted' } }, { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}
