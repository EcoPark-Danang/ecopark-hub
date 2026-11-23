import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import type { ReviewStep4SolidWasteData } from '../types';
import { ReviewStep4SolidWaste } from './ReviewStep4SolidWaste';

const sample = createSampleReportReview(148).steps['solid-waste'];

describe('ReviewStep4SolidWaste', () => {
  it('renders totals, waste tables, storage and collection', () => {
    render(<ReviewStep4SolidWaste data={sample} />);

    expect(screen.getByText('14,250')).toBeInTheDocument();
    expect(screen.getByText('680')).toBeInTheDocument();
    expect(screen.getByText('2,100')).toBeInTheDocument();
    expect(screen.getAllByText('tấn/tháng')).toHaveLength(3);
    expect(screen.queryByText(/kg\/tháng$/)).not.toBeInTheDocument();

    const tables = screen.getAllByRole('table');
    expect(tables).toHaveLength(2);
    const ordinaryTable = tables[0] as HTMLElement;
    const hazardousTable = tables[1] as HTMLElement;
    expect(within(ordinaryTable).getAllByRole('row')).toHaveLength(9);
    expect(within(ordinaryTable).getByText('Nhóm Hữu cơ')).toHaveAttribute(
      'rowspan',
      '2',
    );
    expect(within(ordinaryTable).getByText('4,900')).toBeInTheDocument();
    expect(within(hazardousTable).getAllByRole('row')).toHaveLength(5);
    expect(
      within(hazardousTable).getByText('Kim loại dính dầu mỡ'),
    ).toBeInTheDocument();

    expect(screen.getByText('165 m²')).toBeInTheDocument();
    expect(
      screen.getByText('18 thùng (TT) · 6 thùng (NH)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Trạm tập kết có nắp đậy kín')).toBeInTheDocument();
    expect(
      screen.getByText('Cty CP Môi trường Đô thị Đà Nẵng'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tần suất thu gom: 1 lần / quý'),
    ).toBeInTheDocument();
  });

  it('shows info labels for empty lists and missing collection', () => {
    const data: ReviewStep4SolidWasteData = {
      totals: {
        ordinaryTonsPerMonth: 120,
        hazardousTonsPerMonth: 4,
        otherTonsPerMonth: null,
      },
      ordinaryGroups: {
        organic: [],
        recyclable: [],
        production_scrap: [],
        other: [],
      },
      hazardousRecyclables: [],
      storage: { areaM2: null, equipment: [] },
      collection: {
        ordinary: { isCollected: false, collectorName: null, frequency: null },
        hazardous: { isCollected: false, collectorName: null, frequency: null },
      },
    };

    render(<ReviewStep4SolidWaste data={data} />);

    expect(screen.getAllByText('Chưa khai báo')).toHaveLength(4);
    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(screen.getByText('Chưa khai báo CTR nguy hại')).toBeInTheDocument();
    expect(
      screen.getByText('Chưa khai báo thiết bị lưu giữ'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('Chưa thực hiện thu gom, vận chuyển'),
    ).toHaveLength(2);
  });
});
