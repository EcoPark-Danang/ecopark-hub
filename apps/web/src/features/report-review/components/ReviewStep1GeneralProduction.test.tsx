import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import type { ReviewStep1GeneralProductionData } from '../types';
import { ReviewStep1GeneralProduction } from './ReviewStep1GeneralProduction';

const sample = createSampleReportReview(148).steps['general-production'];

describe('ReviewStep1GeneralProduction', () => {
  it('renders business descriptions and production metrics', () => {
    render(<ReviewStep1GeneralProduction data={sample} />);

    expect(
      screen.getByRole('heading', { name: 'I. Thông tin chung doanh nghiệp' }),
    ).toBeInTheDocument();
    expect(screen.getByText('0400123456')).toBeInTheDocument();
    expect(screen.getByText('850 người')).toBeInTheDocument();
    expect(screen.getByText('Chính thức: 790 người')).toBeInTheDocument();
    expect(
      screen.getByText(/Phôi thép SP20 \(28\.500 tấn\/tháng\)/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Tỷ lệ vận hành/)).toBeNull();
    expect(screen.getByText('3,450,200')).toBeInTheDocument();
    expect(screen.getByText('151,000,000')).toBeInTheDocument();
    expect(screen.getAllByText('VND/tháng')).toHaveLength(3);
  });

  it('shows the materials text exactly as entered, keeping line breaks', () => {
    const materials = 'Thép cán nóng (350 tấn/tháng)\nHợp kim (12,5 tấn/tháng)';
    render(
      <ReviewStep1GeneralProduction
        data={{ ...sample, production: { ...sample.production, materials } }}
      />,
    );

    const text = screen.getByText(/Thép cán nóng \(350 tấn\/tháng\)/);
    expect(text.textContent).toBe(materials);
    expect(text).toHaveClass('whitespace-pre-line');
  });

  it('shows placeholders for missing values', () => {
    const data: ReviewStep1GeneralProductionData = {
      ...sample,
      business: { ...sample.business, address: null },
      reporter: null,
      production: { ...sample.production, materials: '' },
      resources: { ...sample.resources, gridElectricityKwhPerMonth: null },
    };

    render(<ReviewStep1GeneralProduction data={data} />);

    expect(screen.getByText('Chưa khai báo')).toBeInTheDocument();

    const gridTile = screen.getByText('Điện lưới').parentElement;

    expect(gridTile).not.toBeNull();
    expect(within(gridTile as HTMLElement).getByText('—')).toBeInTheDocument();
  });
});
