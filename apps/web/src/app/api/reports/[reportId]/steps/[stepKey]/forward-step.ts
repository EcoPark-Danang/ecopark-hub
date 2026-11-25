import { NextResponse } from 'next/server';

import {
  reportDetailSchema,
  reportStepBodySchema,
  reportStepParamsSchema,
} from '@/features/business-portal/schemas/report-detail';
import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export type ReportStepRouteContext = {
  params: Promise<{ reportId: string; stepKey: string }>;
};

/**
 * Forwards a step mutation with its `If-Match` header; the API owns the
 * version check and answers 428/412 itself.
 */
export async function forwardStepMutation(
  request: Request,
  context: ReportStepRouteContext,
  { method, suffix }: { method: 'PATCH' | 'POST'; suffix: '' | '/complete' },
): Promise<NextResponse> {
  try {
    const { reportId, stepKey } = reportStepParamsSchema.parse(
      await context.params,
    );
    const body = reportStepBodySchema.parse(
      await request.json().catch(() => null),
    );
    const ifMatch = request.headers.get('if-match');
    const data = await authenticatedFetch(
      `/reports/${reportId}/steps/${stepKey}${suffix}`,
      {
        method,
        body,
        ...(ifMatch ? { headers: { 'If-Match': ifMatch } } : {}),
        schema: reportDetailSchema,
      },
    );
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
