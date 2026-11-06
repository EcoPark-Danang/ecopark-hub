'use client';

import type { ReactNode } from 'react';

import { Factory, IdCard } from 'lucide-react';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import type { AuthAccountType } from './AuthRoleProvider';

type AccountTypeTabsProps = {
  children?: ReactNode;
  defaultValue?: AuthAccountType;
  onValueChange?: (value: AuthAccountType) => void;
  value?: AuthAccountType;
};

export function AccountTypeTabs({
  children,
  defaultValue = 'business',
  onValueChange,
  value,
}: AccountTypeTabsProps) {
  return (
    <Tabs
      {...(value ? { value } : { defaultValue })}
      onValueChange={(nextValue) => {
        const nextAccountType: AuthAccountType =
          nextValue === 'staff' ? 'staff' : 'business';
        onValueChange?.(nextAccountType);
      }}
    >
      <TabsList className="relative !h-auto flex w-full items-center overflow-hidden rounded-lg bg-surface-container-low p-1.5">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded bg-card shadow-sm transition-transform duration-200 ease-out dark:bg-[#2a3a56]"
          style={{
            transform:
              (value ?? defaultValue) === 'staff'
                ? 'translateX(100%)'
                : undefined,
          }}
        />
        <TabsTrigger
          className="relative z-10 !h-auto flex-1 gap-1 rounded bg-transparent px-4 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-primary dark:text-[#9aa8c2] dark:hover:text-[#d9e3f0] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#4fc3b5]"
          value="business"
        >
          <Factory aria-hidden="true" className="size-5" />
          Doanh nghiệp
        </TabsTrigger>
        <TabsTrigger
          className="relative z-10 !h-auto flex-1 gap-1 rounded bg-transparent px-4 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-primary dark:text-[#9aa8c2] dark:hover:text-[#d9e3f0] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#4fc3b5]"
          value="staff"
        >
          <IdCard aria-hidden="true" className="size-5" />
          Cán bộ quản lý
        </TabsTrigger>
      </TabsList>
      {children}
    </Tabs>
  );
}
