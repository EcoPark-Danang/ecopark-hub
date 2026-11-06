import type { MouseEventHandler } from 'react';

import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

type AuthBackToLoginLinkProps = {
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function AuthBackToLoginLink({ onClick }: AuthBackToLoginLinkProps) {
  return (
    <div className="-mt-3 border-b border-border/70 pb-4">
      <Link
        className="flex items-center justify-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        href="/dang-nhap"
        {...(onClick ? { onClick } : {})}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Quay lại Đăng nhập
      </Link>
    </div>
  );
}
