import { describe, expect, it } from 'vitest';

import BusinessInformationPage from './page';

describe('BusinessInformationPage', () => {
  it('keeps session-bound business information behind a Suspense boundary', () => {
    const result = BusinessInformationPage({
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
