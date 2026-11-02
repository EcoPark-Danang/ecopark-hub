import type { ReactNode } from 'react';

import { describe, expect, it, vi } from 'vitest';

import { AuthenticatedAppShell } from '@/features/auth/components/AuthenticatedAppShell';

import ProtectedLayout from './layout';

vi.mock('@/features/auth/components/AuthenticatedAppShell', () => ({
  AuthenticatedAppShell: ({ children }: { children: ReactNode }) => children,
}));

vi.mock('./loading', () => ({
  default: () => <div>loading</div>,
}));

describe('ProtectedLayout', () => {
  it('only composes the protected shell under Suspense', () => {
    const children = <div>protected page</div>;
    const result = ProtectedLayout({ children });

    expect(result).not.toBeInstanceOf(Promise);

    const suspense = result as unknown as {
      type: symbol;
      props: { children: { type: unknown; props: { children: ReactNode } } };
    };

    expect(suspense.type).toBe(Symbol.for('react.suspense'));
    expect(suspense.props.children.type).toBe(AuthenticatedAppShell);
    expect(suspense.props.children.props.children).toBe(children);
  });
});
