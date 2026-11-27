import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import type { ReviewStep3WastewaterReuseData } from '../types';
import { ReviewStep3WastewaterReuse } from './ReviewStep3WastewaterReuse';

const sample = createSampleReportReview(148).steps['wastewater-reuse'];

function rowFor(parameter: string) {
  const header = screen.getByRole('rowheader', { name: parameter });
  const row = header.closest('tr');

  expect(row).not.toBeNull();

  return row as HTMLTableRowElement;
}

describe('ReviewStep3WastewaterReuse', () => {
  it('renders flow, treatment and reuse descriptions', () => {
    render(<ReviewStep3WastewaterReuse data={sample} />);

    expect(screen.getByText('280 m³/ngày')).toBeInTheDocument();
    expect(screen.getByText('400 m³/ngày đêm')).toBeInTheDocument();
    expect(
      screen.getByText('(Hệ 1: 150, Hệ 2: 100, Hệ 3: 100, Hệ 4: 50)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Trực tiếp về trạm XLNT tập trung KCN'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Xem tệp đính kèm/)).toBeNull();
    expect(screen.getByText('180 m³/ngày')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Vệ sinh sàn xưởng & rửa bãi, tháp giải nhiệt tuần hoàn, tưới cây xanh',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('≤ 7,500 đồng/m³')).toBeInTheDocument();
    expect(screen.queryByText('Trở ngại')).not.toBeInTheDocument();
  });

  it('renders influent and effluent values per parameter', () => {
    render(<ReviewStep3WastewaterReuse data={sample} />);

    expect(screen.getAllByRole('columnheader')).toHaveLength(4);

    const cod = within(rowFor('COD'));

    expect(cod.getByText('710')).toBeInTheDocument();
    expect(cod.getByText('168')).toBeInTheDocument();
    expect(within(rowFor('pH')).getByText('—')).toBeInTheDocument();
  });

  it('shows barriers and placeholders when the business is not ready', () => {
    const data: ReviewStep3WastewaterReuseData = {
      ...sample,
      reuse: {
        ...sample.reuse,
        purposes: [],
        pilotReadiness: 'not_ready',
        barriers: ['investment_cost', 'other'],
        barrierOther: 'Mặt bằng hạn chế',
      },
    };

    render(<ReviewStep3WastewaterReuse data={data} />);

    expect(screen.getByText('Chưa sẵn sàng')).toBeInTheDocument();
    expect(screen.getByText('Khác: Mặt bằng hạn chế')).toBeInTheDocument();
    expect(screen.getByText('Chưa trả lời')).toBeInTheDocument();
  });
});
