import { redirect } from 'next/navigation';

import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { serverFetch } from '@/lib/api/server';
import { canEditProfile } from '@/lib/auth/permissions';
import { getSession } from '@/lib/auth/session';

import { profileResultSchema } from '../schemas';
import { ChangePasswordForm } from './ChangePasswordForm';
import { ProfileCard } from './ProfileCard';
import { ProfileEditForm } from './ProfileEditForm';

export async function ProfilePageContent() {
  const session = await getSession();
  if (session.status !== 'authenticated') redirect('/dang-nhap');

  const { user: profile } = await serverFetch('/profile', {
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
