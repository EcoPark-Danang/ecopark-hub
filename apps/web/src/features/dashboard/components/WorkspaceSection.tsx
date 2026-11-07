import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type WorkspaceSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function WorkspaceSection({
  title,
  description,
  children,
  className,
}: WorkspaceSectionProps) {
  return (
    <section
      aria-labelledby={`workspace-section-${title}`}
      className={cn(className)}
    >
      <div className="mb-4 space-y-1">
        <h2 className="text-lg font-semibold" id={`workspace-section-${title}`}>
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
