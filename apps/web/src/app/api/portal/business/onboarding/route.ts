import { NextResponse } from 'next/server';

import {
  businessOnboardingRequestSchema,
  businessPortalSchema,
} from '@/features/business-profile/schemas';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    const body = businessOnboardingRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await authenticatedFetch('/portal/business/onboarding', {
      method: 'PUT',
      body,
      schema: businessPortalSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
