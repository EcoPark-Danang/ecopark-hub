import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AuthPageLoadingState } from './AuthPageLoadingState';

describe('AuthPageLoadingState', () => {
  it('does not render duplicate form controls while auth content loads', () => {
    render(<AuthPageLoadingState />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
