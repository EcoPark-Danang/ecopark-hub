import { NextResponse } from 'next/server';

import { reportPeriodSchema } from '@ecopark-hub/api-contract';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

import { parsePeriodId } from '../../parse-period-id';

type RouteContext = { params: Promise<{ periodId: string }> };

export async function POST(
  _request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const id = parsePeriodId((await props.params).periodId);
    const data = await authenticatedFetch(`/report-periods/${id}/unarchive`, {
      method: 'POST',
      schema: reportPeriodSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
