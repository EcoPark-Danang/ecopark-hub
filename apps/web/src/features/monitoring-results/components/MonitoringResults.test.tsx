import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { MonitoringResults } from './MonitoringResults';

function fileList() {
  return screen.getByRole('complementary', {
    name: 'Danh sách file kết quả quan trắc',
  });
}

function fileButtons() {
  return within(fileList()).getAllByRole('button');
}

describe('MonitoringResults', () => {
  it('lists every file and previews the first one', () => {
    render(<MonitoringResults />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Kết quả quan trắc' }),
    ).toBeInTheDocument();
    expect(fileButtons()).toHaveLength(5);
    expect(within(fileList()).getByText('5 file')).toBeInTheDocument();
    expect(fileButtons()[0]).toHaveAttribute('aria-current', 'true');
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Mau_nuoc_thai_Q3_2026.pdf',
      }),
    ).toBeInTheDocument();
  });

  it('previews the file the user picks', async () => {
    const user = userEvent.setup();
    render(<MonitoringResults />);

    await user.click(
      screen.getByRole('button', { name: /Khi_thai_lo_hoi_Q3_2026\.xlsx/ }),
    );

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Khi_thai_lo_hoi_Q3_2026.xlsx',
      }),
    ).toBeInTheDocument();
    expect(fileButtons()[1]).toHaveAttribute('aria-current', 'true');
    expect(fileButtons()[0]).not.toHaveAttribute('aria-current');
  });

  it('filters the list by file name and updates the count', async () => {
    const user = userEvent.setup();
    render(<MonitoringResults />);

    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm theo tên file' }),
      'pdf',
    );

    expect(fileButtons()).toHaveLength(2);
    expect(within(fileList()).getByText('2 file')).toBeInTheDocument();
  });

  it('shows an empty message when nothing matches', async () => {
    const user = userEvent.setup();
    render(<MonitoringResults />);

    await user.type(
      screen.getByRole('searchbox', { name: 'Tìm theo tên file' }),
      'khong-co',
    );

    expect(screen.getByText('Không tìm thấy file phù hợp')).toBeInTheDocument();
    expect(within(fileList()).getByText('0 file')).toBeInTheDocument();
  });

  it('closes the preview and reopens it on selection', async () => {
    const user = userEvent.setup();
    render(<MonitoringResults />);

    await user.click(screen.getByRole('button', { name: 'Đóng xem trước' }));

    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    expect(fileButtons()[0]).not.toHaveAttribute('aria-current');

    await user.click(
      screen.getByRole('button', { name: /Mau_khi_thai_Q2_2026\.pdf/ }),
    );

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Mau_khi_thai_Q2_2026.pdf',
      }),
    ).toBeInTheDocument();
  });
});
