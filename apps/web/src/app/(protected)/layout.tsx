import type { ReactNode } from 'react';

import { redirect } from 'next/navigation';

import { AppShell } from '@/components/layout/AppShell';
import { loginPath, routeRedirect } from '@/lib/auth/guards';
import { getRequestPath } from '@/lib/auth/request-path';
import { getSession } from '@/lib/auth/session';

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const path = await getRequestPath();
  const pathname = path.split('?')[0] ?? path;
  const session = await getSession();

  if (session.status === 'anonymous') {
    redirect(loginPath(path));
  }

  if (session.status === 'expired') {
    redirect(`/api/auth/refresh?next=${encodeURIComponent(path)}`);
  }

  const redirectTo = routeRedirect(
    session.user.role,
    pathname,
    session.user.onboardingRequired,
  );

  if (redirectTo) {
    redirect(redirectTo);
  }

  return <AppShell user={session.user}>{children}</AppShell>;
}
