import { NextResponse } from 'next/server';

import { registerRequestSchema } from '@/features/auth/contracts';
import { registerAccount } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = registerRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await registerAccount(body);

    return NextResponse.json({ data }, { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}
