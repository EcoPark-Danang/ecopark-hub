import { type ReactElement, Suspense, isValidElement } from 'react';

import { describe, expect, it } from 'vitest';

import EditBusinessInformationPage from './page';

function findSuspenseElement(
  node: unknown,
): ReactElement<{ fallback: unknown; children: unknown }> | null {
  if (!isValidElement<{ children?: unknown }>(node)) return null;
  if (node.type === Suspense) {
    return node as unknown as ReactElement<{
      fallback: unknown;
      children: unknown;
    }>;
  }

  const children = node.props.children;
  if (Array.isArray(children)) {
    for (const child of children) {
      const found = findSuspenseElement(child);
      if (found) return found;
    }
    return null;
  }

  return findSuspenseElement(children);
}

describe('EditBusinessInformationPage', () => {
  it('keeps session-bound business edit form behind a Suspense boundary', () => {
    const result = EditBusinessInformationPage();

    expect(result).not.toBeInstanceOf(Promise);

    const suspense = findSuspenseElement(result);
    expect(suspense).not.toBeNull();
    expect(suspense?.props.fallback).toBeDefined();
    expect(suspense?.props.children).toBeDefined();
  });
});
