'use client';

import type { ReactNode } from 'react';

import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppTopbar } from '@/components/layout/AppTopbar';
import {
  SidebarProvider,
  useSidebar,
} from '@/components/layout/SidebarContext';
import { cn } from '@/lib/utils';
import type { SessionUser } from '@/types/session';

type AppShellProps = {
  user: SessionUser;
  children: ReactNode;
  initialCollapsed?: boolean;
};

function AppShellInner({ user, children }: AppShellProps) {
  const { isCollapsed } = useSidebar();
  const mockEnabled = process.env.NEXT_PUBLIC_USE_MOCK_API === 'true';

  return (
    <div className="min-h-svh bg-background">
      <AppSidebar mockEnabled={mockEnabled} role={user.role} />
      <div
        className={cn(
          'flex min-h-svh flex-col transition-[padding] duration-300 ease-in-out',
          isCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64',
        )}
      >
        <AppTopbar user={user} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell(props: AppShellProps) {
  const { initialCollapsed, ...shellProps } = props;
  const providerProps =
    initialCollapsed === undefined ? {} : { initialCollapsed };

  return (
    <SidebarProvider {...providerProps}>
      <AppShellInner {...shellProps} />
    </SidebarProvider>
  );
}
