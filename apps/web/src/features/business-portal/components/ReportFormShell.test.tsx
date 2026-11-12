import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ReportFormShell } from './ReportFormShell';

describe('ReportFormShell', () => {
  it('renders the shared title, progress, slots, and footer once', () => {
    render(
      <ReportFormShell
        completedSteps={['general-production']}
        currentStep="environment-eco-industrial"
        description="Mô tả biểu mẫu"
        footer={<p>Hướng dẫn kiểm tra</p>}
        title="Báo cáo kiểm kê"
      >
        <div>Form content</div>
      </ReportFormShell>,
    );

    expect(
      screen.getByRole('heading', { name: 'Báo cáo kiểm kê' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Mô tả biểu mẫu')).toBeInTheDocument();
    expect(screen.getByText('Form content')).toBeInTheDocument();
    expect(screen.getByText('Hướng dẫn kiểm tra')).toBeInTheDocument();
    expect(
      screen.getAllByRole('navigation', { name: 'Tiến trình biểu mẫu' }),
    ).toHaveLength(1);
  });
});
