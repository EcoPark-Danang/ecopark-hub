'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Building, LayoutDashboard, UserRound } from 'lucide-react';

import { BrandMark } from '@/components/layout/BrandMark';
import { getNavigation } from '@/config/navigation';
import type { NavIcon } from '@/config/navigation';
import { cn } from '@/lib/utils';
import type { Role } from '@/types/role';

const ICONS = {
  building: Building,
  dashboard: LayoutDashboard,
  user: UserRound,
} satisfies Record<NavIcon, typeof LayoutDashboard>;

type NavigationLinksProps = {
  role: Role;
  onNavigate?: () => void;
};

export function NavigationLinks({ role, onNavigate }: NavigationLinksProps) {
  const pathname = usePathname();
  const items = getNavigation(role);

  return (
    <nav aria-label="Điều hướng chính" className="space-y-1 p-3">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              active
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

type AppSidebarProps = {
  role: Role;
  mockEnabled: boolean;
};

export function AppSidebar({ role, mockEnabled }: AppSidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
      <div className="flex h-16 items-center border-b px-4">
        <BrandMark />
      </div>
      <div className="flex-1 overflow-y-auto">
        <NavigationLinks role={role} />
      </div>
      {mockEnabled ? (
        <div className="border-t p-4">
          <p className="rounded-md bg-muted px-2 py-1.5 text-center text-xs text-muted-foreground">
            Dữ liệu mô phỏng
          </p>
        </div>
      ) : null}
    </aside>
  );
}
