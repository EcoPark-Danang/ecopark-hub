import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AuthSupportFooter } from './AuthSupportFooter';

describe('AuthSupportFooter', () => {
  it('shows the shared activation and technical support contact', () => {
    render(<AuthSupportFooter />);

    expect(
      screen.getByText('Hỗ trợ kích hoạt & kỹ thuật:'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '(0236) 3822 555' }),
    ).toHaveAttribute('href', 'tel:02363822555');
    expect(screen.queryByText(/Mã hóa bảo vệ/)).not.toBeInTheDocument();
    expect(screen.queryByText(/hotro@/)).not.toBeInTheDocument();
  });
});
