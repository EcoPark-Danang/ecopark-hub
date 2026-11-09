import { describe, expect, it } from 'vitest';

import BusinessPortalPage from './page';

describe('BusinessPortalPage', () => {
  it('keeps session-bound portal content behind a Suspense boundary', () => {
    const result = BusinessPortalPage();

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
