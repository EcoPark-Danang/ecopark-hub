import { NextResponse } from 'next/server';

import { activationRequestSchema } from '@/features/auth/contracts';
import { activateAccount } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const input = activationRequestSchema.parse(await request.json());
    const data = await activateAccount(input.token, input.password);
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
