import { NextResponse } from 'next/server';

import {
  businessOnboardingRequestSchema,
  businessPortalSchema,
} from '@/features/business-profile/schemas';
import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import { errorResponse } from '@/lib/api/to-error-response';
import { readAccessToken } from '@/lib/auth/cookies';

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    const accessToken = await readAccessToken();
    if (!accessToken) {
      throw new ApiError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Bạn cần đăng nhập để tiếp tục.',
      });
    }
    const body = businessOnboardingRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await serverFetch('/portal/business/onboarding', {
      method: 'PUT',
      body,
      token: accessToken,
      schema: businessPortalSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
