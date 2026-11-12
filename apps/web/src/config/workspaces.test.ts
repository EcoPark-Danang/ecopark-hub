import { describe, expect, it } from 'vitest';

import { getRoleWorkspace } from './workspaces';

describe('role workspaces', () => {
  it('preserves the accepted Admin operations workspace', () => {
    const workspace = getRoleWorkspace('admin');

    expect(workspace).toMatchObject({
      mode: 'operations',
      title: 'Tổng quan',
    });
    expect(workspace.primaryAction).toBeUndefined();
  });

  it('puts duplicate lookup before new enterprise intake for Data Entry', () => {
    const workspace = getRoleWorkspace('data_entry');

    expect(workspace).toMatchObject({
      mode: 'intake',
      primaryAction: {
        label: 'Tạo doanh nghiệp mới',
        href: '/quan-tri/doanh-nghiep/tao-moi',
        kind: 'primary',
      },
    });
    expect(workspace.secondaryActions[0]).toMatchObject({
      label: 'Tra cứu trước khi tạo',
      href: '/quan-tri/doanh-nghiep',
      kind: 'secondary',
    });
  });

  it('keeps Viewer read-only without a mutation action', () => {
    const workspace = getRoleWorkspace('viewer');

    expect(workspace.mode).toBe('read-only');
    expect(workspace.primaryAction).toBeUndefined();
    expect(workspace.secondaryActions).toEqual([]);
  });

  it('makes report review the Officer primary task', () => {
    expect(getRoleWorkspace('officer')).toMatchObject({
      mode: 'review',
      primaryAction: {
        label: 'Duyệt báo cáo',
        href: '/bao-cao/duyet',
        kind: 'primary',
      },
    });
  });

  it('makes report continuation the Business primary task', () => {
    expect(getRoleWorkspace('business')).toMatchObject({
      mode: 'business',
      primaryAction: {
        label: 'Tiếp tục báo cáo',
        href: '/doanh-nghiep/bao-cao/nop-bao-cao',
        kind: 'primary',
      },
    });
  });
});
