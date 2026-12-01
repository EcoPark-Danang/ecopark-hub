import { NextResponse } from 'next/server';

import {
  reportDetailSchema,
  reportParamsSchema,
  reportSubmitBodySchema,
} from '@/features/business-portal/schemas/report-detail';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

type ReportSubmitRouteContext = {
  params: Promise<{ reportId: string }>;
};

/**
 * Forwards report submission with its `If-Match` header; the API owns
 * optimistic-concurrency and step-readiness validation.
 */
export async function POST(
  request: Request,
  context: ReportSubmitRouteContext,
): Promise<NextResponse> {
  try {
    const { reportId } = reportParamsSchema.parse(await context.params);
    const body = reportSubmitBodySchema.parse(
      await request.json().catch(() => null),
    );
    const ifMatch = request.headers.get('if-match');
    const data = await authenticatedFetch(`/reports/${reportId}/submit`, {
      method: 'POST',
      body,
      ...(ifMatch ? { headers: { 'If-Match': ifMatch } } : {}),
      schema: reportDetailSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
