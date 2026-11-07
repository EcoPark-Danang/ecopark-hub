import { Construction } from 'lucide-react';

import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type ModulePlaceholderProps = {
  title: string;
  description: string;
  sectionLabel: string;
};

export function ModulePlaceholder({
  title,
  description,
  sectionLabel,
}: ModulePlaceholderProps) {
  return (
    <div>
      <PageHeader
        actions={<Badge variant="secondary">{sectionLabel}</Badge>}
        description={description}
        title={title}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Construction aria-hidden="true" className="size-5 text-primary" />
            Tính năng đang được hoàn thiện
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            description="Màn hình này sẽ được kết nối với dữ liệu nghiệp vụ trong phiên bản tiếp theo."
            title="Chưa có dữ liệu trực tiếp"
          />
        </CardContent>
      </Card>
    </div>
  );
}
