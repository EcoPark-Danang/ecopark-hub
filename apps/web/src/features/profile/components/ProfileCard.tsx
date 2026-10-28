import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { getInitials } from '@/lib/format';
import { ROLE_LABELS } from '@/types/role';

import type { ProfileUser } from '../schemas';

type ProfileCardProps = { profile: ProfileUser };

function scopeLabel(profile: ProfileUser): string {
  if (profile.role === 'business')
    return profile.businessName ?? 'Doanh nghiệp';
  if (profile.role === 'admin') return 'Quản trị viên hệ thống';
  if (profile.zoneName) return profile.zoneName;
  return profile.zoneIds.length > 0
    ? `${profile.zoneIds.length} khu công nghiệp`
    : 'Chưa phân công khu công nghiệp';
}

export function ProfileCard({ profile }: ProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hồ sơ cá nhân</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar className="size-14">
            <AvatarFallback>{getInitials(profile.fullName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-semibold">{profile.fullName}</p>
            <p className="truncate text-sm text-muted-foreground">
              {profile.email}
            </p>
          </div>
        </div>
        <Separator />
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Vai trò</dt>
            <dd className="mt-1">
              <Badge variant="secondary">{ROLE_LABELS[profile.role]}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Phạm vi</dt>
            <dd className="mt-1 font-medium">{scopeLabel(profile)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Số điện thoại</dt>
            <dd className="mt-1 font-medium">
              {profile.phone ?? 'Chưa cập nhật'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Trạng thái</dt>
            <dd className="mt-1">
              <Badge
                variant={
                  profile.status === 'active' ? 'default' : 'destructive'
                }
              >
                {profile.status === 'active' ? 'Đang hoạt động' : 'Tạm khóa'}
              </Badge>
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
