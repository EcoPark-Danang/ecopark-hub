'use client';

import Link from 'next/link';

import { LogOut, UserRound } from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogout } from '@/features/auth';
import { getInitials } from '@/lib/format';
import { ROLE_LABELS } from '@/types/role';
import type { SessionUser } from '@/types/session';

type UserMenuProps = {
  user: SessionUser;
};

export function UserMenu({ user }: UserMenuProps) {
  const logout = useLogout();
  const profileHref =
    user.role === 'business' ? '/doanh-nghiep/ho-so' : '/quan-tri/ho-so';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label="Mở menu người dùng"
          className="h-auto gap-2.5 px-2 py-1.5 rounded-lg hover:bg-accent/60 transition-colors"
          variant="ghost"
        >
          <Avatar className="size-8 ring-1 ring-border/50">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
              {getInitials(user.fullName)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-left sm:block">
            <span className="block max-w-40 truncate text-sm font-semibold leading-tight">
              {user.fullName}
            </span>
            <span className="block text-[11px] font-normal text-muted-foreground leading-tight">
              {ROLE_LABELS[user.role]}
            </span>
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-medium">
            {user.fullName}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={profileHref}>
            <UserRound aria-hidden="true" className="size-4" />
            Hồ sơ
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={logout.isPending}
          onSelect={() => logout.mutate()}
        >
          <LogOut aria-hidden="true" className="size-4" />
          Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
