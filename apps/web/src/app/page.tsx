import { redirect } from 'next/navigation';

import { getSession } from '@/lib/auth/session';
import { roleHome } from '@/types/role';

export default async function RootPage() {
  const session = await getSession();

  if (session.status === 'authenticated') {
    redirect(
      session.user.onboardingRequired
        ? '/doanh-nghiep/xac-nhan-thong-tin'
        : roleHome(session.user.role),
    );
  }

  if (session.status === 'expired') {
    redirect('/api/auth/refresh');
  }

  redirect('/dang-nhap');
}
