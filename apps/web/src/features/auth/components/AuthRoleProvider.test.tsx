import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AuthRoleProvider, useAuthRole } from './AuthRoleProvider';

function RoleHarness() {
  const { accountType, setAccountType } = useAuthRole();

  return (
    <>
      <output>{accountType}</output>
      <button onClick={() => setAccountType('staff')} type="button">
        Chọn cán bộ
      </button>
    </>
  );
}

describe('AuthRoleProvider', () => {
  it('keeps the selected role in shared auth state', () => {
    render(
      <AuthRoleProvider>
        <RoleHarness />
      </AuthRoleProvider>,
    );

    expect(screen.getByText('business')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Chọn cán bộ' }));

    expect(screen.getByText('staff')).toBeInTheDocument();
  });
});
