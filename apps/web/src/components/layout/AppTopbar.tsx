'use client';

import { PanelLeftOpen } from 'lucide-react';

import { AppBreadcrumb } from '@/components/layout/AppBreadcrumb';
import { MobileNav } from '@/components/layout/MobileNav';
import { useSidebar } from '@/components/layout/SidebarContext';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { UserMenu } from '@/components/layout/UserMenu';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { SessionUser } from '@/types/session';

type AppTopbarProps = {
  user: SessionUser;
};

export function AppTopbar({ user }: AppTopbarProps) {
  const { isCollapsed, toggleSidebar } = useSidebar();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-md lg:px-6 transition-colors">
      <MobileNav role={user.role} />

      {isCollapsed && (
        <Tooltip delayDuration={50}>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleSidebar}
              aria-label="Mở rộng thanh bên (Cmd+B)"
              className="hidden lg:flex size-8 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <PanelLeftOpen aria-hidden="true" className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Mở rộng thanh bên (Cmd+B)
          </TooltipContent>
        </Tooltip>
      )}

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
