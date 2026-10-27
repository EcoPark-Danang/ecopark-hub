'use client';

import { usePathname } from 'next/navigation';

import { MobileNav } from '@/components/layout/MobileNav';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { UserMenu } from '@/components/layout/UserMenu';
import { getPageTitle } from '@/config/navigation';
import type { SessionUser } from '@/types/session';

type AppTopbarProps = {
  user: SessionUser;
};

export function AppTopbar({ user }: AppTopbarProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur lg:px-8">
      <MobileNav role={user.role} />
      <p className="min-w-0 flex-1 truncate text-sm font-medium">
        {getPageTitle(pathname)}
      </p>
      <ThemeToggle />
      <UserMenu user={user} />
    </header>
  );
}
