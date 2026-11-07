'use client';

import { useState } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Factory,
  FileCheck2,
  LayoutDashboard,
  PhoneCall,
  Recycle,
  Search,
  Settings2,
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
import { getNavigation, getNavigationSections } from '@/config/navigation';
import type { NavIcon } from '@/config/navigation';
import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';
import { type Role, roleHome } from '@/types/role';

const ICONS = {
  assignment: ClipboardList,
  building: Building2,
  dashboard: LayoutDashboard,
  factory: Factory,
  fileCheck: FileCheck2,
  recycle: Recycle,
  search: Search,
  settings: Settings2,
  phone: PhoneCall,
  user: UserRound,
  users: Users,
} satisfies Record<NavIcon, typeof LayoutDashboard>;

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
  const sections = getNavigationSections(role);
  const items = getNavigation(role);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(
    () => Object.fromEntries(sections.map((section) => [section.key, true])),
  );
  const [flyoutSection, setFlyoutSection] = useState<string | null>(null);
  const activeItem = [...items]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    );

  const renderSection = (section: (typeof sections)[number]) => {
    const SectionIcon = ICONS[section.icon];
    const isOpen = openSections[section.key] ?? true;
    const firstItem = section.items[0];

    if (!firstItem) return null;

    if (isCollapsed) {
      const sectionActive = activeItem?.group === section.key;

      return (
        <div
          key={section.key}
          className="group relative flex justify-center"
          onBlur={(event) => {
            const nextTarget = event.relatedTarget;
            if (
              !nextTarget ||
              !(nextTarget instanceof Node) ||
              !event.currentTarget.contains(nextTarget)
            ) {
              setFlyoutSection(null);
            }
          }}
          onFocus={() => setFlyoutSection(section.key)}
          onMouseEnter={() => setFlyoutSection(section.key)}
          onMouseLeave={() => setFlyoutSection(null)}
        >
          <Link
            href={firstItem.href}
            onClick={() => {
              setFlyoutSection(null);
              onNavigateAction?.();
            }}
            aria-current={sectionActive ? 'page' : undefined}
            aria-label={section.label}
            className={cn(
              'relative flex size-10 items-center justify-center rounded-lg transition-all duration-150',
              sectionActive
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <SectionIcon aria-hidden="true" className="size-5" />
          </Link>
          <div
            aria-label={section.label}
            className={cn(
              'absolute left-full top-0 z-50 ml-0 min-w-56 rounded-xl border bg-card p-2 shadow-xl transition-all duration-150',
              flyoutSection === section.key
                ? 'visible pointer-events-auto opacity-100'
                : 'invisible pointer-events-none opacity-0',
            )}
            role="menu"
          >
            {section.items.map((item) => {
              const active = activeItem?.href === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    setFlyoutSection(null);
                    onNavigateAction?.();
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                  role="menuitem"
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div key={section.key} className="space-y-1">
        {!isCollapsed && (
          <div className="flex w-full items-center justify-between rounded-md text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground">
            <Link
              href={firstItem.href}
              {...(onNavigateAction ? { onClick: onNavigateAction } : {})}
              className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left"
            >
              <SectionIcon aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{section.label}</span>
            </Link>
            <button
              aria-label={`${isOpen ? 'Thu gọn' : 'Mở rộng'} ${section.label}`}
              aria-controls={`nav-section-${section.key}`}
              aria-expanded={isOpen}
              className="rounded-md p-2 transition-colors hover:bg-muted/60"
              onClick={() =>
                setOpenSections((current) => ({
                  ...current,
                  [section.key]: !isOpen,
                }))
              }
              type="button"
            >
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'size-4 shrink-0 transition-transform',
                  !isOpen && '-rotate-90',
                )}
              />
            </button>
          </div>
        )}
        {isOpen && (
          <div
            className={cn('space-y-1', !isCollapsed && 'pl-3')}
            id={`nav-section-${section.key}`}
          >
            {section.items.map((item) => {
              const Icon = ICONS[item.icon];
              const active = activeItem?.href === item.href;

              const linkContent = (
                <Link
                  href={item.href}
                  {...(onNavigateAction ? { onClick: onNavigateAction } : {})}
                  aria-current={active ? 'page' : undefined}
                  aria-label={isCollapsed ? item.label : undefined}
                  className={cn(
                    'group relative flex items-center gap-3 rounded-lg text-sm font-medium transition-all duration-150',
                    isCollapsed
                      ? 'mx-auto size-10 justify-center'
                      : 'w-full px-3 py-2.5',
                    active
                      ? 'bg-primary font-semibold text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      'shrink-0 transition-transform duration-150 group-hover:scale-110',
                      isCollapsed ? 'size-5' : 'size-4',
                      active
                        ? 'text-primary-foreground'
                        : 'text-muted-foreground group-hover:text-foreground',
                    )}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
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
        )}
      </div>
    );
  };

  return (
    <nav
      aria-label="Điều hướng chính"
      className={cn('space-y-3', isCollapsed ? 'p-2' : 'p-3')}
    >
      {sections.map(renderSection)}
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
        'relative fixed inset-y-0 left-0 z-30 hidden flex-col overflow-visible border-r bg-card/95 backdrop-blur-xs transition-[width] duration-300 ease-in-out lg:flex',
        isCollapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <Tooltip delayDuration={50}>
        <TooltipTrigger asChild>
          <Button
            size="icon"
            variant="outline"
            onClick={toggleSidebar}
            aria-label={
              isCollapsed
                ? 'Mở rộng thanh điều hướng (Cmd+B)'
                : 'Thu gọn thanh điều hướng (Cmd+B)'
            }
            title={isCollapsed ? 'Mở rộng (Cmd+B)' : 'Thu gọn (Cmd+B)'}
            className="absolute right-0 top-13 z-50 size-6 translate-x-1/2 rounded-full border-border bg-card text-muted-foreground shadow-md transition-colors hover:border-primary hover:bg-card hover:text-primary"
          >
            {isCollapsed ? (
              <ChevronRight aria-hidden="true" className="size-4" />
            ) : (
              <ChevronLeft aria-hidden="true" className="size-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {isCollapsed
            ? 'Mở rộng thanh điều hướng'
            : 'Thu gọn thanh điều hướng'}
        </TooltipContent>
      </Tooltip>

      <div
        className={cn(
          'flex h-16 items-center border-b px-3.5 transition-all',
          isCollapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <BrandMark compact={isCollapsed} href={roleHome(role)} />
      </div>

      <div
        className={cn(
          'flex-1 py-2',
          isCollapsed ? 'overflow-visible' : 'overflow-y-auto',
        )}
      >
        <NavigationLinks isCollapsed={isCollapsed} role={role} />
      </div>

      <div className="space-y-2 border-t p-2">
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

        <div
          className={cn(
            'flex items-center rounded-xl bg-primary/5 text-muted-foreground',
            isCollapsed
              ? 'mx-auto size-10 justify-center'
              : 'gap-2 px-3 py-2 text-xs',
          )}
        >
          {isCollapsed ? (
            <Tooltip delayDuration={50}>
              <TooltipTrigger asChild>
                <PhoneCall aria-hidden="true" className="size-4 text-primary" />
              </TooltipTrigger>
              <TooltipContent side="right">
                Hotline: {siteConfig.supportPhone}
              </TooltipContent>
            </Tooltip>
          ) : (
            <a
              className="truncate transition-colors hover:text-primary"
              href={siteConfig.supportPhoneHref}
            >
              Hotline BQL: {siteConfig.supportPhone}
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}
