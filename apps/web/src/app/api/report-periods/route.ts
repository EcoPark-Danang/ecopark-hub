import { NextResponse } from 'next/server';

import { z } from 'zod';

import {
  createReportPeriodRequestSchema,
  reportPeriodSchema,
} from '@ecopark-hub/api-contract';

import {
  authenticatedFetch,
  authenticatedFetchPaginated,
} from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const queryString = new URL(request.url).search;

    const { data, pagination, meta } = await authenticatedFetchPaginated(
      `/report-periods${queryString}`,
      {
        method: 'GET',
        schema: z.array(reportPeriodSchema),
      },
    );

    return NextResponse.json({ data, meta: { ...meta, pagination } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = createReportPeriodRequestSchema.parse(
      await request.json().catch(() => null),
    );

    const data = await authenticatedFetch('/report-periods', {
      method: 'POST',
      body,
      schema: reportPeriodSchema,
    });

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
