import Image from 'next/image';
import Link from 'next/link';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-5 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/dang-nhap"
          className="group flex min-w-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Ecopark Innovation Hub - Đăng nhập"
        >
          <span className="relative block aspect-[1830/687] w-44 shrink-0 overflow-hidden px-2 py-1.5 transition-transform duration-200 group-hover:scale-[1.02] sm:w-56">
            <Image
              src="/ecopark-light-logo.png"
              alt="Ecopark Innovation Hub"
              fill
              priority
              sizes="(max-width: 640px) 176px, 224px"
              className="object-contain dark:hidden"
            />
            <Image
              src="/ecopark-dark-logo.png"
              alt=""
              fill
              priority
              sizes="(max-width: 640px) 176px, 224px"
              className="hidden object-contain dark:block"
            />
          </span>
        </Link>
      </div>
    </header>
  );
}
