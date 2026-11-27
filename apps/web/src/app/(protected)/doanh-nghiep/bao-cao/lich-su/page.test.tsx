import { describe, expect, it } from 'vitest';

import BusinessReportHistoryPage from './page';

describe('BusinessReportHistoryPage', () => {
  it('keeps session-bound history content behind a Suspense boundary', () => {
    const result = BusinessReportHistoryPage({
      searchParams: Promise.resolve({}),
    });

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
