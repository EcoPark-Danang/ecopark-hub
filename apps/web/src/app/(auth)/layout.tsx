import type { ReactNode } from 'react';

import { BrandMark } from '@/components/layout/BrandMark';
import { siteConfig } from '@/config/site';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/30 p-4">
      <BrandMark size="large" />
      <div className="w-full max-w-xl">{children}</div>
      <p className="text-center text-xs text-muted-foreground">
        {siteConfig.name} · Hệ thống quản lý môi trường khu công nghiệp
      </p>
    </main>
  );
}
