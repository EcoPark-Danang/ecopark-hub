import { NextResponse } from 'next/server';

import {
  createReportDraftInputSchema,
  reportSummarySchema,
} from '@/features/business-portal/schemas/report-setup';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = createReportDraftInputSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await authenticatedFetch('/reports/drafts', {
      method: 'POST',
      body,
      schema: reportSummarySchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
