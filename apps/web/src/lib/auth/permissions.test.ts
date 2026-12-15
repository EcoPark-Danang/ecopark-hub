import { describe, expect, it } from 'vitest';

import {
  PERMISSIONS,
  canAccessPath,
  canCreateBusiness,
  canDeleteBusiness,
  canUpdateBusiness,
  hasPermission,
} from './permissions';

describe('permission matrix', () => {
  it('grants dashboard access only to internal roles', () => {
    expect(hasPermission('admin', 'dashboard:view')).toBe(true);
    expect(hasPermission('officer', 'dashboard:view')).toBe(true);
    expect(hasPermission('viewer', 'dashboard:view')).toBe(true);
    expect(hasPermission('business', 'dashboard:view')).toBe(false);
  });

  it('grants portal access only to business users', () => {
    expect(hasPermission('business', 'portal:view')).toBe(true);
    expect(hasPermission('admin', 'portal:view')).toBe(false);
  });

  it('grants report creation to business, data entry, and officers only', () => {
    expect(hasPermission('business', 'reports:submit')).toBe(true);
    expect(hasPermission('data_entry', 'reports:create')).toBe(true);
    expect(hasPermission('officer', 'reports:create')).toBe(true);
    expect(hasPermission('viewer', 'reports:create')).toBe(false);
    expect(hasPermission('admin', 'reports:create')).toBe(true);
    expect(hasPermission('data_entry', 'reports:review')).toBe(false);
  });

  it('allows only admins to manage users and configure the system', () => {
    expect(hasPermission('admin', 'users:manage')).toBe(true);
    expect(hasPermission('officer', 'users:manage')).toBe(false);
    expect(hasPermission('admin', 'system:configure')).toBe(true);
    expect(hasPermission('viewer', 'system:configure')).toBe(false);
  });

  it('makes viewer profiles read-only', () => {
    expect(hasPermission('viewer', 'profile:view')).toBe(true);
    expect(hasPermission('viewer', 'profile:update')).toBe(false);
  });

  it('defines a unique permission for every matrix column', () => {
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length);
  });

  it('enforces the route and role matrix', () => {
    expect(canAccessPath('admin', '/quan-tri')).toBe(true);
    expect(canAccessPath('admin', '/quan-tri/nguoi-dung')).toBe(true);
    expect(canAccessPath('admin', '/quan-tri/doanh-nghiep/tao-moi')).toBe(true);
    expect(canAccessPath('data_entry', '/quan-tri/doanh-nghiep/tao-moi')).toBe(
      true,
    );
    expect(canAccessPath('officer', '/quan-tri/nguoi-dung')).toBe(false);
    expect(canAccessPath('viewer', '/quan-tri/nguoi-dung')).toBe(false);
    expect(canAccessPath('business', '/quan-tri')).toBe(false);
    expect(canAccessPath('business', '/doanh-nghiep')).toBe(true);
    expect(canAccessPath('officer', '/doanh-nghiep')).toBe(false);
    expect(canAccessPath('viewer', '/quan-tri/ho-so')).toBe(true);
    expect(canAccessPath('business', '/doanh-nghiep/bao-cao/nop-bao-cao')).toBe(
      true,
    );
    expect(
      canAccessPath('data_entry', '/doanh-nghiep/bao-cao/nop-bao-cao/1'),
    ).toBe(true);
    expect(
      canAccessPath('officer', '/doanh-nghiep/bao-cao/nop-bao-cao/1'),
    ).toBe(true);
    expect(canAccessPath('admin', '/doanh-nghiep/bao-cao/nop-bao-cao')).toBe(
      true,
    );
    expect(canAccessPath('viewer', '/doanh-nghiep/bao-cao/nop-bao-cao/1')).toBe(
      false,
    );
    expect(canAccessPath('business', '/doanh-nghiep/bao-cao/lich-su')).toBe(
      true,
    );
    expect(canAccessPath('business', '/bao-cao/nop')).toBe(false);
    expect(canAccessPath('viewer', '/bao-cao/duyet')).toBe(false);
    expect(canAccessPath('officer', '/bao-cao/duyet')).toBe(true);
    expect(canAccessPath('data_entry', '/bao-cao/duyet')).toBe(false);
    expect(canAccessPath('data_entry', '/bao-cao/nop')).toBe(true);
    expect(canAccessPath('data_entry', '/bao-cao/danh-sach')).toBe(true);
    expect(canAccessPath('viewer', '/bao-cao/danh-sach')).toBe(false);
    expect(canAccessPath('viewer', '/quan-tri/ky-bao-cao')).toBe(false);
    expect(canAccessPath('admin', '/quan-tri/ky-bao-cao')).toBe(true);
    expect(canAccessPath('business', '/quan-tri/ho-so')).toBe(false);
    expect(canAccessPath('business', '/doanh-nghiep/thong-tin')).toBe(true);
    expect(canAccessPath('business', '/doanh-nghiep/thong-tin/chinh-sua')).toBe(
      true,
    );
    expect(canAccessPath('business', '/doanh-nghiep/quan-trac')).toBe(true);
    expect(canAccessPath('officer', '/doanh-nghiep/thong-tin')).toBe(false);
    expect(canAccessPath('officer', '/doanh-nghiep/thong-tin/chinh-sua')).toBe(
      false,
    );
    expect(canAccessPath('business', '/doanh-nghiep/phe-pham')).toBe(true);
    expect(canAccessPath('business', '/doanh-nghiep/phe-pham/goi-y')).toBe(
      true,
    );
    expect(canAccessPath('officer', '/doanh-nghiep/phe-pham')).toBe(false);
    expect(canAccessPath('business', '/tai-che-phe-pham/danh-sach')).toBe(
      false,
    );
    expect(canAccessPath('business', '/quan-tri/doanh-nghiep/tao-moi')).toBe(
      false,
    );
    expect(canAccessPath('officer', '/doanh-nghiep/ho-so')).toBe(false);
    expect(canAccessPath('business', '/bao-cao/duyet')).toBe(false);
  });

  it('keeps business mutation capabilities aligned with lifecycle rules', () => {
    expect(canCreateBusiness('admin')).toBe(true);
    expect(canCreateBusiness('data_entry')).toBe(true);
    expect(canCreateBusiness('officer')).toBe(false);
    expect(canUpdateBusiness('admin', 'onboarded')).toBe(true);
    expect(canUpdateBusiness('data_entry', 'uninvited')).toBe(true);
    expect(canUpdateBusiness('data_entry', 'invited')).toBe(false);
    expect(canUpdateBusiness('viewer', 'uninvited')).toBe(false);
    expect(canDeleteBusiness('admin', 'uninvited')).toBe(true);
    expect(canDeleteBusiness('admin', 'active')).toBe(false);
    expect(canDeleteBusiness('data_entry', 'uninvited')).toBe(false);
  });
});
