import { NextResponse } from 'next/server';

import { activationPayloadSchema } from '@/features/auth/contracts';
import { activateAccount } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { assertSameOrigin } from '@/lib/security/origin';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const input = activationPayloadSchema.parse(await request.json());
    const data = await activateAccount(input.token, input.password);
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
