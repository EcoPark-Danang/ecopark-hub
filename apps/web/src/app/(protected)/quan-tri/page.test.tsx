import { describe, expect, it } from 'vitest';

import DashboardPage from './page';

describe('DashboardPage', () => {
  it('keeps session-bound dashboard content behind a Suspense boundary', () => {
    const result = DashboardPage();

    expect(result).not.toBeInstanceOf(Promise);

    const suspense = result as unknown as {
      type: symbol;
      props: { fallback: unknown; children: unknown };
    };

    expect(suspense.type).toBe(Symbol.for('react.suspense'));
    expect(suspense.props.fallback).toBeDefined();
    expect(suspense.props.children).toBeDefined();
  });
});
