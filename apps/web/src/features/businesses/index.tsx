import 'server-only';

import { getCurrentUser } from '@/lib/auth/current-user';

import { BusinessManagement } from './components/BusinessManagement';

/**
 * Async server component: read session (cookies/connection) should wrapped in <Suspense> at page when `cacheComponents` is enabled.
 */
export async function BusinessManagementPageContent() {
  const currentUser = await getCurrentUser();

  return (
    <BusinessManagement
      role={
        currentUser.status === 'authenticated'
          ? currentUser.user.role
          : 'viewer'
      }
    />
  );
}
