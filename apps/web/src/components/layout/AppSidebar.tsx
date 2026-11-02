'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Building,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  Users,
} from 'lucide-react';

import { BrandMark } from '@/components/layout/BrandMark';
import { useSidebar } from '@/components/layout/SidebarContext';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { getNavigation } from '@/config/navigation';
import type { NavIcon } from '@/config/navigation';
import { cn } from '@/lib/utils';
import { type Role, roleHome } from '@/types/role';

const ICONS = {
  building: Building,
  dashboard: LayoutDashboard,
  user: UserRound,
  users: Users,
} satisfies Record<NavIcon, typeof LayoutDashboard>;

const GROUP_LABELS = {
  core: 'Nghiệp vụ',
  system: 'Hệ thống & Cá nhân',
};

type NavigationLinksProps = {
  role: Role;
  isCollapsed?: boolean;
  onNavigateAction?: () => void;
};

export function NavigationLinks({
  role,
  isCollapsed = false,
  onNavigateAction,
}: NavigationLinksProps) {
  const pathname = usePathname();
  const items = getNavigation(role);

  // Group items
  const coreItems = items.filter((item) => item.group === 'core');
  const systemItems = items.filter((item) => item.group === 'system');

  const renderGroup = (
    groupItems: typeof items,
    groupKey: 'core' | 'system',
    showSeparator = false,
  ) => {
    if (groupItems.length === 0) return null;

    return (
      <div key={groupKey} className="space-y-1">
        {showSeparator && (
          <div
            className={cn(
              'my-2.5 h-px bg-border/60',
              isCollapsed ? 'mx-2' : 'mx-3',
            )}
            role="separator"
          />
        )}
        {!isCollapsed && (
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            {GROUP_LABELS[groupKey]}
          </p>
        )}
        {groupItems.map((item) => {
          const Icon = ICONS[item.icon];
          const active =
            item.href === '/quan-tri' || item.href === '/doanh-nghiep'
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          const linkContent = (
            <Link
              href={item.href}
              {...(onNavigateAction ? { onClick: onNavigateAction } : {})}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150',
                isCollapsed
                  ? 'size-10 justify-center mx-auto'
                  : 'px-3 py-2.5 w-full',
                active
                  ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              {active && !isCollapsed && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary"
                />
              )}
              <Icon
                aria-hidden="true"
                className={cn(
                  'shrink-0 transition-transform duration-150 group-hover:scale-110',
                  isCollapsed ? 'size-5' : 'size-4',
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground group-hover:text-foreground',
                )}
              />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );

          if (isCollapsed) {
            return (
              <Tooltip key={item.href} delayDuration={50}>
                <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={12}>
                  <span>{item.label}</span>
                </TooltipContent>
              </Tooltip>
            );
          }

          return <div key={item.href}>{linkContent}</div>;
        })}
      </div>
    );
  };

  return (
    <nav
      aria-label="Điều hướng chính"
      className={cn('space-y-3', isCollapsed ? 'p-2' : 'p-3')}
    >
      {renderGroup(coreItems, 'core', false)}
      {renderGroup(systemItems, 'system', true)}
    </nav>
  );
}

type AppSidebarProps = {
  role: Role;
  mockEnabled: boolean;
};

export function AppSidebar({ role, mockEnabled }: AppSidebarProps) {
  const { isCollapsed, toggleSidebar } = useSidebar();

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden flex-col border-r bg-card/95 backdrop-blur-xs transition-[width] duration-300 ease-in-out lg:flex',
        isCollapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex h-16 items-center border-b px-3.5 transition-all',
          isCollapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <BrandMark compact={isCollapsed} href={roleHome(role)} />
        {!isCollapsed && (
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleSidebar}
            aria-label="Thu gọn thanh điều hướng (Cmd+B)"
            title="Thu gọn (Cmd+B)"
            className="size-8 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <PanelLeftClose aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        <NavigationLinks isCollapsed={isCollapsed} role={role} />
      </div>

      <div className="border-t p-2 space-y-2">
        {mockEnabled && (
          <div
            className={cn(
              'rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-center',
              isCollapsed ? 'p-1.5' : 'px-2.5 py-1.5',
            )}
          >
            {isCollapsed ? (
              <Tooltip delayDuration={50}>
                <TooltipTrigger asChild>
                  <span className="block text-center text-[10px] font-bold">
                    MOCK
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Chế độ dữ liệu mô phỏng (Mock API)
                </TooltipContent>
              </Tooltip>
            ) : (
              <p className="text-xs font-medium">Dữ liệu mô phỏng</p>
            )}
          </div>
        )}

        <div
          className={cn(
            'flex items-center rounded-lg bg-muted/40 text-muted-foreground',
            isCollapsed
              ? 'size-10 justify-center mx-auto'
              : 'gap-2 px-3 py-2 text-xs',
          )}
        >
          {isCollapsed ? (
            <Tooltip delayDuration={50}>
              <TooltipTrigger asChild>
                <div className="flex items-center justify-center">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="right">
                Hệ thống Ecopark: Trực tuyến (v1.0)
              </TooltipContent>
            </Tooltip>
          ) : (
            <>
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              <span className="truncate">Hệ thống: Trực tuyến</span>
            </>
          )}
        </div>

        {isCollapsed && (
          <div className="flex justify-center pt-1">
            <Tooltip delayDuration={50}>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={toggleSidebar}
                  aria-label="Mở rộng thanh điều hướng (Cmd+B)"
                  className="size-10 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <PanelLeftOpen aria-hidden="true" className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                Mở rộng thanh điều hướng (Cmd+B)
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </aside>
  );
}
