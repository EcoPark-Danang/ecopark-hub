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

    expect(
      screen.getByText('Dữ liệu cập nhật theo hồ sơ quan trắc Q4/2026'),
    ).toBeInTheDocument();
    expect(screen.getByText('280 m³/ngày')).toBeInTheDocument();
    expect(screen.getByText('400 m³/ngày đêm')).toBeInTheDocument();
    expect(
      screen.getByText('(Hệ 1: 150, Hệ 2: 100, Hệ 3: 100, Hệ 4: 50)'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Trực tiếp về trạm XLNT tập trung KCN'),
    ).toBeInTheDocument();
    expect(screen.getByText('KQ_QuanTrac_Q4_2026.pdf')).toBeInTheDocument();
    expect(screen.getByText('(3.2 MB)')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Xem tệp đính kèm' }),
    ).toBeDisabled();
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
      monitoringFiles: [
        { id: 1, fileName: 'KQ.pdf', sizeBytes: 2048, url: '/files/1' },
      ],
      reuse: {
        ...sample.reuse,
        purposes: [],
        pilotReadiness: 'not_ready',
        barriers: ['investment_cost', 'other'],
        barrierOther: 'Mặt bằng hạn chế',
      },
    };

    render(<ReviewStep3WastewaterReuse data={data} />);

    expect(
      screen.getByRole('link', { name: 'Xem tệp đính kèm' }),
    ).toHaveAttribute('href', '/files/1');
    expect(screen.getByText('Chưa sẵn sàng')).toBeInTheDocument();
    expect(screen.getByText('Khác: Mặt bằng hạn chế')).toBeInTheDocument();
    expect(screen.getByText('Chưa trả lời')).toBeInTheDocument();
  });
});
