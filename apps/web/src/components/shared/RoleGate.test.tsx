import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RoleGate } from './RoleGate';

describe('RoleGate', () => {
  it('renders children when the role has the permission', () => {
    render(
      <RoleGate role="admin" permission="users:manage">
        <span>Quản lý người dùng</span>
      </RoleGate>,
    );

    expect(screen.getByText('Quản lý người dùng')).toBeInTheDocument();
  });

  it('renders the fallback when the role lacks the permission', () => {
    render(
      <RoleGate
        role="viewer"
        permission="users:manage"
        fallback={<span>Không có quyền</span>}
      >
        <span>Quản lý người dùng</span>
      </RoleGate>,
    );

    expect(screen.getByText('Không có quyền')).toBeInTheDocument();
    expect(screen.queryByText('Quản lý người dùng')).not.toBeInTheDocument();
  });
});
