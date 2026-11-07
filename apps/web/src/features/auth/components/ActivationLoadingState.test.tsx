import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ActivationLoadingState } from './ActivationLoadingState';

describe('ActivationLoadingState', () => {
  it('does not show the invalid-link state while activation preview is loading', () => {
    render(<ActivationLoadingState />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByText('Đang tải thông tin kích hoạt…'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Liên kết không hợp lệ')).not.toBeInTheDocument();
  });
});
