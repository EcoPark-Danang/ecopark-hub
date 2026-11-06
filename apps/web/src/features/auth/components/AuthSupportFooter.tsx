import { siteConfig } from '@/config/site';

export function AuthSupportFooter() {
  return (
    <p className="pt-1 text-center text-xs text-muted-foreground">
      Hỗ trợ kích hoạt &amp; kỹ thuật:{' '}
      <a
        className="font-semibold text-primary hover:underline"
        href={siteConfig.supportPhoneHref}
      >
        {siteConfig.supportPhone}
      </a>
    </p>
  );
}
