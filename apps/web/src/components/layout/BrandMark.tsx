import Image from 'next/image';
import Link from 'next/link';

import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';

type BrandMarkProps = {
  compact?: boolean;
  className?: string;
  size?: 'default' | 'large';
};

export function BrandMark({
  compact = false,
  className,
  size = 'default',
}: BrandMarkProps) {
  return (
    <Link
      href="/"
      aria-label={siteConfig.name}
      className={cn('flex items-center font-semibold', className)}
    >
      {compact ? (
        <span className="relative size-10 shrink-0 overflow-hidden">
          <Image
            src="/ecopark-light-logo.png"
            alt="Ecopark Innovation Hub"
            width={229}
            height={86}
            sizes="40px"
            loading="eager"
            className="absolute left-0 top-1/2 max-w-none -translate-y-[35%] dark:hidden"
          />
          <Image
            src="/ecopark-dark-logo.png"
            alt="Ecopark Innovation Hub"
            loading="eager"
            width={229}
            height={86}
            sizes="40px"
            className="absolute left-0 top-1/2 hidden max-w-none -translate-y-[35%] dark:block"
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
