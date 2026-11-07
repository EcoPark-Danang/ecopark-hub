import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ProtectedLoading from './loading';

describe('ProtectedLoading', () => {
  it('reserves the shared shell geometry and section hierarchy', () => {
    render(<ProtectedLoading />);

    expect(screen.getByLabelText('Đang tải thanh điều hướng')).toHaveClass(
      'w-64',
    );
    expect(screen.getByTestId('protected-loading-header')).toHaveClass('h-16');
    expect(screen.getByTestId('protected-loading-content')).toHaveClass(
      'lg:pl-64',
    );
    expect(screen.getAllByTestId('sidebar-loading-section')).toHaveLength(6);
  });
});
