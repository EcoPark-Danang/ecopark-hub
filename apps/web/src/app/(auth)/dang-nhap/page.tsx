import { Suspense } from 'react';

import type { Metadata } from 'next';

import { LoginForm } from '@/features/auth';
import { AuthPageLoadingState } from '@/features/auth/components/AuthPageLoadingState';
import { safeNext } from '@/lib/auth/safe-next';

export const metadata: Metadata = {
  title: 'Đăng nhập',
};

type LoginPageProps = {
  searchParams: Promise<{
    next?: string | string[];
  }>;
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<AuthPageLoadingState />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = typeof params.next === 'string' ? safeNext(params.next) : null;

  return <LoginForm next={next} />;
}
