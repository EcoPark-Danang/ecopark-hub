import Image from 'next/image';
import Link from 'next/link';

import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';
import type { HomeRoute } from '@/types/role';

type BrandMarkProps = {
  compact?: boolean;
  className?: string;
  href?: '/' | HomeRoute;
  size?: 'default' | 'large';
};

export function BrandMark({
  compact = false,
  className,
  href = '/',
  size = 'default',
}: BrandMarkProps) {
  return (
    <Link
      href={href}
      aria-label={siteConfig.name}
      className={cn('flex items-center font-semibold', className)}
    >
      {compact ? (
        <span className="relative size-10 shrink-0 overflow-hidden">
          <Image
            src="/logo-light.png"
            alt="Ecopark Innovation Hub"
            width={291}
            height={283}
            sizes="40px"
            loading="eager"
            className="size-full object-contain dark:hidden"
          />
          <Image
            src="/logo-dark.png"
            alt="Ecopark Innovation Hub"
            width={289}
            height={283}
            sizes="40px"
            loading="eager"
            className="hidden size-full object-contain dark:block"
          />
        </span>
      ) : (
        <span
          className={cn(
            'relative block shrink-0 overflow-hidden px-2 py-1.5',
            size === 'large'
              ? 'aspect-[1830/687] w-80 max-w-[calc(100vw-2rem)]'
              : 'aspect-[1830/687] w-40',
          )}
        >
          <Image
            src="/ecopark-light-logo.png"
            alt="Ecopark Innovation Hub"
            loading="eager"
            fill
            priority={size === 'large'}
            sizes={
              size === 'large' ? '(max-width: 640px) 90vw, 352px' : '160px'
            }
            className="object-contain dark:hidden"
          />
          <Image
            src="/ecopark-dark-logo.png"
            alt="Ecopark Innovation Hub"
            loading="eager"
            fill
            priority={size === 'large'}
            sizes={
              size === 'large' ? '(max-width: 640px) 90vw, 352px' : '160px'
            }
            className="hidden object-contain dark:block"
          />
        </span>
      )}
      <span className="sr-only">
        <span>{siteConfig.name}</span>
        <span>Quản lý môi trường</span>
      </span>
    </Link>
  );
}
