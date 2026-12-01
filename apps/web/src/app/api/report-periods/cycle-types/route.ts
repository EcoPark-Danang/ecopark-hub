import { NextResponse } from 'next/server';

import { z } from 'zod';

import { reportCycleTypeOptionSchema } from '@ecopark-hub/api-contract';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

export async function GET(): Promise<NextResponse> {
  try {
    const data = await authenticatedFetch('/report-periods/cycle-types', {
      method: 'GET',
      schema: z.array(reportCycleTypeOptionSchema),
    });

    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}
