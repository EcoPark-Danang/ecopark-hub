import { describe, expect, it } from 'vitest';

import { getNavigation } from './navigation';

describe('navigation filtering', () => {
  it('shows dashboard and profile to admins', () => {
    expect(getNavigation('admin').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/ho-so',
    ]);
  });

  it('shows dashboard and profile to officers and viewers', () => {
    expect(getNavigation('officer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/ho-so',
    ]);
    expect(getNavigation('viewer').map((item) => item.href)).toEqual([
      '/quan-tri',
      '/quan-tri/ho-so',
    ]);
  });

  it('shows the portal and profile to business users', () => {
    expect(getNavigation('business').map((item) => item.href)).toEqual([
      '/doanh-nghiep',
      '/doanh-nghiep/ho-so',
    ]);
  });
});
