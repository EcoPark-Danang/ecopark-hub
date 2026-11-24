import { NextResponse } from 'next/server';

import {
  reportSetupQuerySchema,
  reportSetupSchema,
} from '@/features/business-portal/schemas/report-setup';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { businessId } = reportSetupQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const query = businessId === undefined ? '' : `?businessId=${businessId}`;
    const data = await authenticatedFetch(`/reports/setup${query}`, {
      method: 'GET',
      schema: reportSetupSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
