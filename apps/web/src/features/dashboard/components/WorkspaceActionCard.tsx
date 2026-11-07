import type { ReactNode } from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';

type WorkspaceActionCardProps = {
  title: string;
  description: string;
  action?: ReactNode;
  children?: ReactNode;
};

export function WorkspaceActionCard({
  title,
  description,
  action,
  children,
}: WorkspaceActionCardProps) {
  return (
    <Card>
      <CardHeader>
        <h3 className="leading-none font-semibold">{title}</h3>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {children}
        {action ? <div>{action}</div> : null}
      </CardContent>
    </Card>
  );
}
