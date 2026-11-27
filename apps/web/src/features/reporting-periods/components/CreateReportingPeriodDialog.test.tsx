import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { buildReportPeriod } from '../test/report-period';
import { CreateReportingPeriodDialog } from './CreateReportingPeriodDialog';

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useReportPeriods', () => ({
  useReportPeriodMutations: () => ({
    create: { mutateAsync: mocks.create, isPending: false },
  }),
}));

function renderDialog() {
  const onOpenChangeAction = vi.fn();
  render(
    <CreateReportingPeriodDialog
      open
      onOpenChangeAction={onOpenChangeAction}
    />,
  );
  return { onOpenChangeAction, user: userEvent.setup() };
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Tên kỳ báo cáo/), 'Kỳ thử nghiệm');
  await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-05-01');
  await user.type(screen.getByLabelText('Ngày kết thúc'), '2026-05-31');
}

const submit = () => screen.getByRole('button', { name: 'Tạo kỳ báo cáo' });

beforeEach(() => {
  mocks.create.mockReset();
  mocks.create.mockResolvedValue(buildReportPeriod());
});

describe('CreateReportingPeriodDialog', () => {
  it('shows validation errors for missing fields', async () => {
    const { user } = renderDialog();

    await user.click(submit());

    expect(
      screen.getByText('Tên kỳ báo cáo phải có ít nhất 3 ký tự.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn ngày bắt đầu.')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', async () => {
    const { user } = renderDialog();

    await user.type(screen.getByLabelText(/Tên kỳ báo cáo/), 'Kỳ thử nghiệm');
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-05-31');
    await user.type(screen.getByLabelText('Ngày kết thúc'), '2026-05-01');
    await user.click(submit());

    expect(
      screen.getByText('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'),
    ).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('prefills the deadline with the end date until the user edits it', async () => {
    const { user } = renderDialog();
    const deadline = screen.getByLabelText('Hạn nộp');

    await user.type(screen.getByLabelText('Ngày kết thúc'), '2026-05-31');
    expect(deadline).toHaveValue('2026-05-31');

    await user.clear(deadline);
    await user.type(deadline, '2026-06-15');
    await user.clear(screen.getByLabelText('Ngày kết thúc'));
    await user.type(screen.getByLabelText('Ngày kết thúc'), '2026-05-20');
    expect(deadline).toHaveValue('2026-06-15');
  });

  it('submits a valid period and closes the dialog', async () => {
    const { onOpenChangeAction, user } = renderDialog();

    await fillValidForm(user);
    await user.click(submit());

    expect(mocks.create).toHaveBeenCalledWith({
      name: 'Kỳ thử nghiệm',
      cycleType: 'annual',
      startDate: '2026-05-01',
      endDate: '2026-05-31',
    });
    expect(onOpenChangeAction).toHaveBeenCalledWith(false);
  });

  it('sends the deadline once the user edits it', async () => {
    const { user } = renderDialog();

    await fillValidForm(user);
    const deadline = screen.getByLabelText('Hạn nộp');
    await user.clear(deadline);
    await user.type(deadline, '2026-06-10');
    await user.click(submit());

    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({ submissionDeadlineDate: '2026-06-10' }),
    );
  });

  it('shows the all-businesses hint for supplementary periods', async () => {
    const { user } = renderDialog();

    await user.click(screen.getByRole('combobox', { name: /Loại chu kỳ/ }));
    await user.click(screen.getByRole('option', { name: 'Bổ sung' }));

    expect(
      screen.getByText('Kỳ bổ sung áp dụng cho tất cả doanh nghiệp.'),
    ).toBeInTheDocument();
  });

  it.each([
    ['name', /Tên kỳ báo cáo/],
    ['date_range', 'Ngày bắt đầu'],
    ['start_date', 'Ngày bắt đầu'],
  ])('maps PERIOD_OVERLAP reason %s onto the form', async (reason, label) => {
    mocks.create.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'PERIOD_OVERLAP',
        message: 'overlap',
        details: { conflicts: [{ id: 3, name: 'Kỳ cũ', reason }] },
      }),
    );
    const { onOpenChangeAction, user } = renderDialog();

    await fillValidForm(user);
    await user.click(submit());

    expect(await screen.findByLabelText(label)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByText(/Kỳ cũ/)).toBeInTheDocument();
    expect(onOpenChangeAction).not.toHaveBeenCalledWith(false);
  });

  it('shows the form error when the server rejects a field the form does not render', async () => {
    mocks.create.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'invalid',
        details: {
          issues: [{ path: 'cycleType', message: 'Unknown cycle type' }],
        },
      }),
    );
    const { onOpenChangeAction, user } = renderDialog();

    await fillValidForm(user);
    await user.click(submit());

    expect(await screen.findByRole('alert')).toHaveTextContent(/\S/);
    expect(onOpenChangeAction).not.toHaveBeenCalledWith(false);
  });

  it('keeps the form error hidden when a rendered field shows the server issue', async () => {
    mocks.create.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'invalid',
        details: {
          issues: [
            { path: 'name', message: 'Tên đã bị từ chối.' },
            { path: 'cycleType', message: 'Unknown cycle type' },
          ],
        },
      }),
    );
    const { user } = renderDialog();

    await fillValidForm(user);
    await user.click(submit());

    expect(await screen.findByText('Tên đã bị từ chối.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
