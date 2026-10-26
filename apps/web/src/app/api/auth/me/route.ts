import { NextResponse } from 'next/server';

import { ApiError } from '@/lib/api/errors';
import { errorResponse } from '@/lib/api/to-error-response';
import { getSession } from '@/lib/auth/session';

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getSession();

    if (session.status !== 'authenticated') {
      throw new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Bạn cần đăng nhập để tiếp tục.',
      });
    }

    return NextResponse.json({ data: { user: session.user } });
  } catch (error) {
    return errorResponse(error);
  }
}
