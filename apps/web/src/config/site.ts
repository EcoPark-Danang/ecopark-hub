const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? '(0236) 3822 555';

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? 'Ecopark Hub',
  description:
    'Hệ thống quản lý và báo cáo môi trường khu công nghiệp Ecopark Đà Nẵng.',
  supportPhone,
  supportPhoneHref: `tel:${supportPhone.replace(/\D/g, '')}`,
} as const;
