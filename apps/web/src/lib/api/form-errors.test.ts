import { describe, expect, it, vi } from 'vitest';

import { applyFieldIssues } from './form-errors';

describe('applyFieldIssues', () => {
  it('maps known API issue paths to form fields', () => {
    const setError = vi.fn();
    const form = {
      getValues: () => ({ currentPassword: '', newPassword: '' }),
      setError,
    };

    applyFieldIssues(form, [
      { path: 'currentPassword', message: 'Mật khẩu hiện tại không đúng.' },
    ]);

    expect(setError).toHaveBeenCalledWith('currentPassword', {
      type: 'server',
      message: 'Mật khẩu hiện tại không đúng.',
    });
  });

  it('maps unknown API issue paths to the form root', () => {
    const setError = vi.fn();
    const form = {
      getValues: () => ({ currentPassword: '' }),
      setError,
    };

    applyFieldIssues(form, [{ path: 'unknown', message: 'Invalid value.' }]);

    expect(setError).toHaveBeenCalledWith('root', {
      type: 'server',
      message: 'Invalid value.',
    });
  });
});
