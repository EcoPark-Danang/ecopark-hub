import type { ReactNode } from 'react';
import { Suspense } from 'react';

import { AuthenticatedAppShell } from '@/features/auth/components/AuthenticatedAppShell';

import ProtectedLoading from './loading';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ProtectedLoading />}>
      <AuthenticatedAppShell>{children}</AuthenticatedAppShell>
    </Suspense>
  );
}
