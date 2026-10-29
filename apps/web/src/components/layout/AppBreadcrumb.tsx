'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ChevronRight, Home } from 'lucide-react';

import { getBreadcrumbs } from '@/config/navigation';
import { cn } from '@/lib/utils';

type AppBreadcrumbProps = {
  className?: string;
};

export function AppBreadcrumb({ className }: AppBreadcrumbProps) {
  const pathname = usePathname();
  const items = getBreadcrumbs(pathname);

  // Determine root home href based on path
  const rootHref = pathname.startsWith('/doanh-nghiep')
    ? '/doanh-nghiep'
    : '/quan-tri';

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex items-center min-w-0', className)}
    >
      <ol className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
        <li className="flex items-center">
          <Link
            href={rootHref}
            className="flex items-center text-muted-foreground/70 hover:text-foreground transition-colors p-1 rounded hover:bg-accent/40"
            title="Trang chủ"
            aria-label="Trang chủ"
          >
            <Home aria-hidden="true" className="size-3.5 sm:size-4" />
          </Link>
        </li>

        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li
              key={`${item.label}-${index}`}
              className="flex items-center gap-1.5 min-w-0"
            >
              <ChevronRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground/40"
              />
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={cn(
                    'truncate max-w-[150px] sm:max-w-[280px]',
                    isLast
                      ? 'font-medium text-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="truncate max-w-[120px] sm:max-w-[200px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
