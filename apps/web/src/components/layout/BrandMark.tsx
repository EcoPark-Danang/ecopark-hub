import Link from 'next/link';

import { Leaf } from 'lucide-react';

import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';

type BrandMarkProps = {
  compact?: boolean;
  className?: string;
};

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <Link
      href="/"
      className={cn('flex items-center gap-2 font-semibold', className)}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/85 text-primary-foreground shadow-xs shadow-primary/25">
        <Leaf aria-hidden="true" className="size-4.5" />
      </span>
      {compact ? null : (
        <span className="flex flex-col leading-tight">
          <span>{siteConfig.name}</span>
          <span className="text-xs font-normal text-muted-foreground">
            Quản lý môi trường
          </span>
        </span>
      )}
    </Link>
  );
}
