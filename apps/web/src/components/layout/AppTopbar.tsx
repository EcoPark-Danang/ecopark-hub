'use client';

import { AppBreadcrumb } from '@/components/layout/AppBreadcrumb';
import { MobileNav } from '@/components/layout/MobileNav';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { UserMenu } from '@/components/layout/UserMenu';
import type { SessionUser } from '@/types/session';

type AppTopbarProps = {
  user: SessionUser;
};

export function AppTopbar({ user }: AppTopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md lg:px-6 transition-colors">
      <MobileNav role={user.role} />

      <div className="flex-1 min-w-0">
        <AppBreadcrumb />
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <ThemeToggle />
        <div
          className="hidden sm:block h-4 w-px bg-border/60 mx-1"
          aria-hidden="true"
        />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
