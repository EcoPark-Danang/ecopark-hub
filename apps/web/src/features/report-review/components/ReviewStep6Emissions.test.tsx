import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import type { ReviewStep6EmissionsData } from '../types';
import { ReviewStep6Emissions } from './ReviewStep6Emissions';

const sample = createSampleReportReview(148).steps.emissions;

describe('ReviewStep6Emissions', () => {
  it('renders sources, pollutants, treatment, GHG and reduction measures', () => {
    render(<ReviewStep6Emissions data={sample} />);

    expect(screen.getByText('Có phát sinh khí thải')).toBeInTheDocument();
    expect(screen.getByText('Lò hơi')).toBeInTheDocument();
    expect(
      screen.getByText('Nguồn khác: Dây chuyền nung phôi và cán thép'),
    ).toBeInTheDocument();
    expect(screen.getByText('32,500')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(6);
    expect(
      screen.getByText('Xyclon lắng bụi + Tháp hấp thụ kiềm ướt'),
    ).toBeInTheDocument();
    expect(screen.getByText('38.5 triệu VNĐ/tháng')).toBeInTheDocument();
    expect(screen.getByText('4,120.5')).toBeInTheDocument();
    expect(screen.getByText('tCO₂e/năm')).toBeInTheDocument();
    expect(screen.getByText('Tiết kiệm năng lượng')).toBeInTheDocument();
    expect(screen.getByText('15.5')).toBeInTheDocument();
  });

  it('shows concentrations without flagging them against a limit', () => {
    const data: ReviewStep6EmissionsData = {
      ...sample,
      pollutants: [
        { parameter: 'Bụi tổng (TSP)', concentration: 240, standard: 200 },
        { parameter: 'SO₂', concentration: 120, standard: 500 },
      ],
    };

    render(<ReviewStep6Emissions data={data} />);

    expect(screen.getByText('240')).toHaveClass('text-slate-900');
    expect(screen.getByText('240')).not.toHaveClass('text-red-600');
    expect(
      screen.queryByRole('columnheader', { name: 'QCVN 19 (Cột B)' }),
    ).not.toBeInTheDocument();
  });

  it('shows only the "no emission" notice when there is no emission', () => {
    const data: ReviewStep6EmissionsData = {
      ...sample,
      emission: { ...sample.emission, hasEmission: false },
    };

    render(<ReviewStep6Emissions data={data} />);

    expect(
      screen.queryByText('I. Nguồn phát sinh & Quy mô khí thải công nghiệp'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('Doanh nghiệp không phát sinh khí thải công nghiệp.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.queryByText('II. Thông số ô nhiễm & Hệ thống xử lý khí thải'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('4,120.5')).not.toBeInTheDocument();
    expect(screen.queryByText('Tiết kiệm năng lượng')).not.toBeInTheDocument();
  });

  it('shows info labels for "no" and "not yet" answers', () => {
    const data: ReviewStep6EmissionsData = {
      ...sample,
      pollutants: [],
      treatment: {
        hasSystem: false,
        technology: null,
        efficiencyPercent: null,
        operatingCostMillionVndPerMonth: null,
      },
      ghg: { hasCalculation: false, totalTco2e: null },
      reduction: {
        measures: ['none'],
        measureOther: null,
        potentialPercent: null,
      },
    };

    render(<ReviewStep6Emissions data={data} />);

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.getByText('Chưa đầu tư hệ thống xử lý khí thải'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Chưa tính toán phát thải KNK'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Chưa thực hiện giải pháp giảm phát thải'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Tiềm năng giảm phát thải ước tính'),
    ).not.toBeInTheDocument();
  });
});
