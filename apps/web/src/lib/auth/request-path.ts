import 'server-only';

import { headers } from 'next/headers';

export async function getRequestPath(): Promise<string> {
  const headerStore = await headers();
  return headerStore.get('x-ecopark-pathname') ?? '/';
}
