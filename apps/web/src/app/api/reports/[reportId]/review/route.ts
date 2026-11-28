import { NextResponse } from 'next/server';

import {
  reportReviewBodySchema,
  reportReviewParamsSchema,
  reportReviewResponseSchema,
} from '@/features/report-review/server';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

type ReportReviewRouteContext = {
  params: Promise<{ reportId: string }>;
};

/**
 * Forwards a reviewer decision with its `If-Match` header; the API owns
 * authorization, status transitions, and optimistic-concurrency checks.
 */
export async function POST(
  request: Request,
  context: ReportReviewRouteContext,
): Promise<NextResponse> {
  try {
    const { reportId } = reportReviewParamsSchema.parse(await context.params);
    const body = reportReviewBodySchema.parse(
      await request.json().catch(() => null),
    );
    const payload = {
      decision: body.decision,
      ...(body.comment ? { comment: body.comment } : {}),
    };
    const ifMatch = request.headers.get('if-match');
    const data = await authenticatedFetch(`/reports/${reportId}/review`, {
      method: 'POST',
      body: payload,
      ...(ifMatch ? { headers: { 'If-Match': ifMatch } } : {}),
      schema: reportReviewResponseSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
