import type { LucideIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type WorkspaceKpi = {
  label: string;
  value: string;
  trend?: string;
  status?: string;
  description?: string;
  icon?: LucideIcon;
};

type WorkspaceKpiGridProps = {
  items: readonly WorkspaceKpi[];
};

export function WorkspaceKpiGrid({ items }: WorkspaceKpiGridProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, value, trend, status, description, icon: Icon }) => (
        <Card key={label}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {label}
            </CardTitle>
            {Icon ? (
              <Icon
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
            ) : null}
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tracking-tight">{value}</p>
            {description ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
            {trend ? (
              <p className="mt-1 text-xs text-muted-foreground">{trend}</p>
            ) : null}
            {status ? (
              <Badge className="mt-2" variant="secondary">
                {status}
              </Badge>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
