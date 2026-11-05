import Image from 'next/image';
import Link from 'next/link';

import { BadgeCheck, Headset } from 'lucide-react';

import { siteConfig } from '@/config/site';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="bg-surface-container-low">
        <div className="mx-auto flex min-h-8 max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <BadgeCheck
              aria-hidden="true"
              className="size-4 shrink-0 text-primary"
            />
            <span className="truncate font-semibold uppercase tracking-[0.08em] text-primary">
              Cổng Thông Tin KCN Sinh Thái Đà Nẵng
            </span>
            <span aria-hidden="true" className="hidden text-border sm:inline">
              •
            </span>
            <span className="hidden whitespace-nowrap sm:inline">
              UBND TP Đà Nẵng - Sở Khoa học &amp; Công nghệ
            </span>
          </div>

          <div className="hidden shrink-0 items-center gap-4 md:flex">
            <a
              className="flex items-center gap-1.5 whitespace-nowrap"
              href={siteConfig.supportPhoneHref}
            >
              <Headset aria-hidden="true" className="size-4" />
              Hỗ trợ kỹ thuật:{' '}
              <strong className="font-semibold text-foreground">
                {siteConfig.supportPhone}
              </strong>
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-5 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/dang-nhap"
          className="flex min-w-0 items-center gap-3"
          aria-label="EIP Danang - Đăng nhập"
        >
          <span className="relative flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 p-1 shadow-sm ring-1 ring-primary/10 dark:bg-primary/15 dark:ring-primary/30">
            <Image
              alt=""
              fill
              priority
              sizes="44px"
              src="/logo-light.png"
              className="object-contain p-1 dark:hidden"
            />
            <Image
              alt=""
              fill
              priority
              sizes="44px"
              src="/logo-dark.png"
              className="hidden object-contain p-1 dark:block"
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold tracking-tight text-primary sm:text-lg">
              EIP DANANG
            </span>
            <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground sm:text-xs">
              Nền tảng KCN Sinh thái &amp; Chuyển đổi Xanh
            </span>
          </span>
        </Link>
      </div>
    </header>
  );
}
