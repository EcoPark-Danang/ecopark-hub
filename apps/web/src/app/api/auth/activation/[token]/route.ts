import { NextResponse } from 'next/server';

import { previewActivation } from '@/features/auth/server';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  try {
    const { token } = await params;
    return NextResponse.json({ data: await previewActivation(token) });
  } catch (error) {
    return errorResponse(error);
  }
}
