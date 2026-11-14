import { headers } from 'next/headers';

import { randomUUID } from 'node:crypto';
import 'server-only';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export function createRequestId(): string {
  return randomUUID();
}

export function normalizeRequestId(value: string | null | undefined): string {
  return value && REQUEST_ID_PATTERN.test(value) ? value : createRequestId();
}

export async function getRequestId(): Promise<string> {
  try {
    const requestHeaders = await headers();
    return normalizeRequestId(requestHeaders.get('x-request-id'));
  } catch {
    return createRequestId();
  }
}
