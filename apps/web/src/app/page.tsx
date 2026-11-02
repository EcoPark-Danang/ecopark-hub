import type { ReactNode } from 'react';
import { Suspense } from 'react';

import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/session';
import { roleHome } from '@/types/role';

export default function RootPage() {
  return (
    <Suspense
      fallback={<Skeleton aria-label="Đang tải" className="h-8 w-48" />}
    >
      <RootRedirect />
    </Suspense>
  );
}

async function RootRedirect(): Promise<ReactNode> {
  await connection();
  const session = await getSession();

  if (session.status === 'unavailable') {
    return (
      <main className="flex min-h-svh items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <SessionUnavailable />
        </div>
      </main>
    );
  }

  if (session.status === 'authenticated') {
    redirect(
      session.user.onboardingRequired
        ? '/doanh-nghiep/xac-nhan-thong-tin'
        : roleHome(session.user.role),
    );
  }

  if (session.status === 'expired') {
    redirect('/api/auth/refresh');
  }

  redirect('/dang-nhap');

  return null;
}
