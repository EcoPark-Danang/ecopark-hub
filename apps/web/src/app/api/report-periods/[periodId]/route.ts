import { NextResponse } from 'next/server';

import { z } from 'zod';

import {
  reportPeriodSchema,
  updateReportPeriodRequestSchema,
} from '@ecopark-hub/api-contract';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { errorResponse } from '@/lib/api/to-error-response';

import { parsePeriodId } from '../parse-period-id';

type RouteContext = { params: Promise<{ periodId: string }> };

export async function GET(
  _request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const id = parsePeriodId((await props.params).periodId);
    const data = await authenticatedFetch(`/report-periods/${id}`, {
      method: 'GET',
      schema: reportPeriodSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const id = parsePeriodId((await props.params).periodId);
    const body = updateReportPeriodRequestSchema.parse(
      await request.json().catch(() => null),
    );
    const data = await authenticatedFetch(`/report-periods/${id}`, {
      method: 'PATCH',
      body,
      schema: reportPeriodSchema,
    });
    return NextResponse.json({ data });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  props: RouteContext,
): Promise<NextResponse> {
  try {
    const id = parsePeriodId((await props.params).periodId);
    await authenticatedFetch(`/report-periods/${id}`, {
      method: 'DELETE',
      schema: z.undefined(),
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
