import { NextResponse } from 'next/server';

import { reportPeriodStatsSchema } from '@ecopark-hub/api-contract';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const queryString = new URL(request.url).search;

    const data = await authenticatedFetch(
      `/report-periods/stats${queryString}`,
      { method: 'GET', schema: reportPeriodStatsSchema },
    );

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
