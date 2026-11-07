'use client';

import { useState } from 'react';

import { Menu } from 'lucide-react';

import { NavigationLinks } from '@/components/layout/AppSidebar';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { type Role, roleHome } from '@/types/role';

type MobileNavProps = {
  role: Role;
};

export function MobileNav({ role }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          aria-label="Mở điều hướng"
          className="lg:hidden"
          size="icon"
          variant="ghost"
        >
          <Menu aria-hidden="true" className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-72 p-0" side="left">
        <SheetHeader className="border-b p-4">
          <SheetTitle className="sr-only">Điều hướng</SheetTitle>
          <SheetDescription className="sr-only">
            Menu điều hướng chính
          </SheetDescription>
          <BrandMark href={roleHome(role)} />
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <NavigationLinks
            onNavigateAction={() => setOpen(false)}
            role={role}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
