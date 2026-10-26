import { NextResponse } from 'next/server';

import { loginSchema } from '@/features/auth/contracts';
import { loginWithCredentials } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = loginSchema.parse(await request.json().catch(() => null));
    const data = await loginWithCredentials(body);

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
