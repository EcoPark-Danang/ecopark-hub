import 'server-only';

import { PageHeader } from '@/components/shared/PageHeader';
import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { serverFetchForPage } from '@/lib/api/server';
import { getCurrentUser } from '@/lib/auth/current-user';
import { canEditProfile } from '@/lib/auth/permissions';

import { ChangePasswordForm } from './components/ChangePasswordForm';
import { ProfileCard } from './components/ProfileCard';
import { ProfileEditForm } from './components/ProfileEditForm';
import { profileResultSchema } from './schemas';

export async function ProfilePageContent() {
  const session = await getCurrentUser();

  if (session.status === 'unavailable') {
    return <SessionUnavailable />;
  }

  const { user: profile } = await serverFetchForPage('/profile', {
    token: session.accessToken,
    schema: profileResultSchema,
  });
  const canEdit = canEditProfile(session.user.role);

  return (
    <div>
      <PageHeader
        actions={canEdit ? null : <Badge variant="secondary">Chỉ đọc</Badge>}
        description="Thông tin tài khoản và phạm vi truy cập của bạn."
        title="Hồ sơ"
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <ProfileCard profile={profile} />
        <div className="space-y-4 lg:col-span-2">
          {canEdit ? (
            <>
              <ProfileEditForm profile={profile} />
              <ChangePasswordForm />
            </>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Quyền truy cập</CardTitle>
                <CardDescription>
                  Tài khoản người xem chỉ có thể xem hồ sơ.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Liên hệ quản trị viên nếu bạn cần cập nhật thông tin cá nhân
                  hoặc thay đổi mật khẩu.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
