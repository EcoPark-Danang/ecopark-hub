import type { ReactNode } from 'react';

import { cookies } from 'next/headers';
import { connection } from 'next/server';

import { AppShell } from '@/components/layout/AppShell';
import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { SIDEBAR_COOKIE_NAME } from '@/config/sidebar';
import { getCurrentUser } from '@/lib/auth/current-user';

export async function AuthenticatedAppShell({
  children,
}: {
  children: ReactNode;
}): Promise<ReactNode> {
  await connection();

  const [currentUser, cookieStore] = await Promise.all([
    getCurrentUser(),
    cookies(),
  ]);

  if (currentUser.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  const initialCollapsed =
    cookieStore.get(SIDEBAR_COOKIE_NAME)?.value === 'true';

  return (
    <AppShell initialCollapsed={initialCollapsed} user={currentUser.user}>
      {children}
    </AppShell>
  );
}
