import type { NextResponse } from 'next/server';

import {
  type ReportStepRouteContext,
  forwardStepMutation,
} from './forward-step';

export function PATCH(
  request: Request,
  context: ReportStepRouteContext,
): Promise<NextResponse> {
  return forwardStepMutation(request, context, { method: 'PATCH', suffix: '' });
}
