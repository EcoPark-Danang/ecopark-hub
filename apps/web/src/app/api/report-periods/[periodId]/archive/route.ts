import { NextResponse } from 'next/server';

import {
  archiveReportPeriodRequestSchema,
  reportPeriodSchema,
} from '@ecopark-hub/api-contract';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

import { parsePeriodId } from '../../parse-period-id';

type RouteContext = { params: Promise<{ periodId: string }> };

export async function POST(
  request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const id = parsePeriodId((await props.params).periodId);
    // The body is optional: an absent or empty body means "no reason".
    const rawBody = await request.json().catch(() => ({}));
    const body = archiveReportPeriodRequestSchema.parse(rawBody ?? {});
    const data = await authenticatedFetch(`/report-periods/${id}/archive`, {
      method: 'POST',
      body,
      schema: reportPeriodSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
