import 'server-only';

import { redirect } from 'next/navigation';

import type { ReactNode } from 'react';
import { Suspense } from 'react';

import 'server-only';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { Skeleton } from '@/components/ui/skeleton';
import { getCurrentUser } from '@/lib/auth/current-user';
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
  const currentUser = await getCurrentUser();

  if (currentUser.status === 'unavailable') {
    return (
      <main className="flex min-h-svh items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <SessionUnavailable />
        </div>
      </main>
    );
  }

  if (currentUser.status === 'authenticated') {
    redirect(
      currentUser.user.onboardingRequired
        ? '/doanh-nghiep/xac-nhan-thong-tin'
        : roleHome(currentUser.user.role),
    );
  }

  return null;
}
