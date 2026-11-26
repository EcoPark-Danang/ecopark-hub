import { NextResponse } from 'next/server';

import {
  generateReportPeriodsRequestSchema,
  generateReportPeriodsResponseSchema,
} from '@ecopark-hub/api-contract';

import { authenticatedFetchWithStatus } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = generateReportPeriodsRequestSchema.parse(
      await request.json().catch(() => null),
    );

    const { data, status } = await authenticatedFetchWithStatus(
      '/report-periods/generate',
      {
        method: 'POST',
        body,
        schema: generateReportPeriodsResponseSchema,
      },
    );

    // Forward the upstream status: 200 for dryRun / nothing created, else 201.
    return NextResponse.json({ data }, { status });
  } catch (error) {
    return errorResponse(error);
  }
}
