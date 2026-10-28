import { NextResponse } from 'next/server';

import { previewPasswordReset } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  try {
    const { token } = await params;
    return NextResponse.json({ data: await previewPasswordReset(token) });
  } catch (error) {
    return errorResponse(error);
  }
}
