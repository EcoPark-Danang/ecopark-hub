import { headers } from 'next/headers';

import 'server-only';

export async function getRequestPath(): Promise<string> {
  const headerStore = await headers();
  return headerStore.get('x-ecopark-pathname') ?? '/';
}
