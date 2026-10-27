import type { ReactNode } from 'react';

import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppTopbar } from '@/components/layout/AppTopbar';
import type { SessionUser } from '@/types/session';

type AppShellProps = {
  user: SessionUser;
  children: ReactNode;
};

export function AppShell({ user, children }: AppShellProps) {
  const mockEnabled = process.env.NEXT_PUBLIC_USE_MOCK_API === 'true';

  return (
    <div className="min-h-svh bg-background">
      <AppSidebar mockEnabled={mockEnabled} role={user.role} />
      <div className="lg:pl-64">
        <AppTopbar user={user} />
        <main className="mx-auto w-full max-w-7xl p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
