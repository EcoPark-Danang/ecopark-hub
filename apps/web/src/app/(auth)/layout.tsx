import type { ReactNode } from 'react';

import { PublicHeader } from '@/components/layout/PublicHeader';
import { siteConfig } from '@/config/site';
import { AuthRoleProvider } from '@/features/auth/components/AuthRoleProvider';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthRoleProvider>
      <div className="flex min-h-svh flex-col bg-muted/30">
        <PublicHeader />
        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8 sm:px-6 lg:py-10">
          <div className="w-full max-w-xl">{children}</div>
          <p className="text-center text-xs text-muted-foreground">
            {siteConfig.name} · Hệ thống quản lý môi trường khu công nghiệp
          </p>
        </main>
      </div>
    </AuthRoleProvider>
  );
}
