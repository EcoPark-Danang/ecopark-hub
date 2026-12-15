import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import {
  completeReportStep,
  saveReportStepDraft,
} from '../api/report-steps.api';
import type { ReportDetail } from '../schemas/report-detail';
import { reportStepContext } from '../test/report-step-context';
import { Step1GeneralProduction } from './Step1GeneralProduction';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('../api/report-steps.api', () => ({
  completeReportStep: vi.fn(),
  saveReportStepDraft: vi.fn(),
}));

const saveDraftMock = vi.mocked(saveReportStepDraft);
const completeMock = vi.mocked(completeReportStep);

const completedSection = {
  businessName: 'Công ty Thép Dana-Ý',
  taxCode: '0400123456',
  industrialPark: 'Khu Công nghiệp Hòa Khánh',
  address: 'Đường số 3, KCN Hòa Khánh',
  contactName: 'Nguyễn Văn A',
  titleDepartment: '',
  phone: '0900000000',
  productionField: 'Luyện thép',
  totalEmployees: 120,
  officialEmployees: 100,
  seasonalEmployees: null,
  otherEmployees: null,
  materials: 'Thép phế liệu',
  capacityQuantity: 2500,
  capacityUnit: 'tấn/tháng',
  cleanWaterSource: 'Thủy cục KCN',
  cleanWaterMonthly: 300,
  gridElectricityMonthly: 50000,
  renewableElectricityMonthly: null,
  boilerCapacity: null,
  coalType: '',
  coalMonthly: null,
  biomassMonthly: null,
  lpgMonthly: null,
  dieselMonthly: null,
  otherFuelName: '',
  otherFuelMonthly: null,
  otherFuelUnit: '',
  electricityCostMonthly: 90000000,
  fuelCostMonthly: null,
  recycledRevenueMonthly: null,
  environmentalDamageCost: '',
};

const businessDetail = {
  id: 1,
  name: 'Công ty TNHH Minh Phát',
  taxCode: '0401234567',
  email: 'business@example.com',
  phone: '0904567890',
  address: 'Đường số 3, KCN Hòa Khánh',
  zone: { id: 1, name: 'Khu công nghiệp Hòa Khánh' },
  operatingStatus: 'active' as const,
  isFdi: false,
  reportCycleTypeId: 1,
  reportCycleLockedYear: null,
};

function detail(version: number): ReportDetail {
  return { version } as ReportDetail;
}

describe('Step1GeneralProduction', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it.each(['2.5', '25000.12'])(
    'accepts a decimal plant capacity of %s',
    async (value) => {
      const user = userEvent.setup();
      render(<Step1GeneralProduction report={reportStepContext()} />);
      const input = screen.getByLabelText('Giá trị công suất nhà máy');

      await user.clear(input);
      await user.type(input, value);

      expect(input).toBeValid();
    },
  );

  it('rejects more than two decimal places', async () => {
    const user = userEvent.setup();
    render(<Step1GeneralProduction report={reportStepContext()} />);
    const input = screen.getByLabelText('Giá trị công suất nhà máy');

    await user.clear(input);
    await user.type(input, '2.123');

    expect(input).toBeInvalid();
  });

  it('allows two-decimal input on resource, fuel, and cost fields while keeping headcounts whole numbers', () => {
    render(<Step1GeneralProduction report={reportStepContext()} />);

    const decimalLabels = [
      'Nước sạch',
      'Điện lưới quốc gia (EVN)',
      'Điện tái tạo tự dùng',
      'Công suất lò hơi',
      'Khối lượng than',
      'Sinh khối (Viên nén/Trấu)',
      'Khí dầu mỏ hóa lỏng (LPG/Gas)',
      'Dầu máy phát / xe nâng (DO / FO)',
      'Khối lượng nhiên liệu khác mỗi tháng',
      'Chi phí tiền điện',
      'Chi phí mua nhiên liệu đốt',
      'Doanh thu phụ phẩm / tái chế',
    ];
    for (const label of decimalLabels) {
      expect(screen.getByLabelText(label)).toHaveAttribute('step', '0.01');
    }

    const integerLabels = [
      'Tổng số nhân viên',
      'Công nhân chính thức',
      'Công nhân thời vụ',
      'Lao động khác',
    ];
    for (const label of integerLabels) {
      expect(screen.getByLabelText(label)).not.toHaveAttribute('step');
    }
  });

  it('saves the whole form as a draft with empty numbers as null', async () => {
    const user = userEvent.setup();
    saveDraftMock.mockResolvedValue(detail(5));
    render(<Step1GeneralProduction report={reportStepContext()} />);

    await user.type(
      screen.getByPlaceholderText(
        'Nhập họ và tên người đại diện điền khảo sát',
      ),
      'Nguyễn Văn A',
    );
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    await waitFor(() => expect(saveDraftMock).toHaveBeenCalledTimes(1));
    const [mutation] = saveDraftMock.mock.calls[0]!;
    expect(mutation).toMatchObject({
      reportId: 77,
      stepKey: 'general-production',
      version: 4,
    });
    expect(mutation.data).toMatchObject({
      contactName: 'Nguyễn Văn A',
      seasonalEmployees: null,
      coalMonthly: null,
    });
    expect(toast.success).toHaveBeenCalledWith('Đã lưu nháp.');
    expect(completeMock).not.toHaveBeenCalled();
  });

  it('completes a hydrated step and opens step 2 with the new version', async () => {
    const user = userEvent.setup();
    completeMock.mockResolvedValue(detail(6));
    render(
      <Step1GeneralProduction
        report={reportStepContext({
          stepStatus: 'completed',
          completedSteps: ['general-production'],
          section: completedSection,
        })}
      />,
    );

    expect(screen.getByDisplayValue('Nguyễn Văn A')).toBeInTheDocument();
    // Completed steps are only edited through completion (contract 4.4).
    expect(
      screen.queryByRole('button', { name: 'Lưu nháp' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/doanh-nghiep/bao-cao/nop-bao-cao/2?reportId=77',
      ),
    );
    expect(completeMock.mock.calls[0]![0]).toMatchObject({
      version: 4,
      data: { industrialPark: 'hoa-khanh', totalEmployees: 120 },
    });
  });

  it('prefills the business profile and prevents editing its fields', () => {
    render(
      <Step1GeneralProduction report={reportStepContext({ businessDetail })} />,
    );

    expect(screen.getByDisplayValue(businessDetail.name)).toHaveAttribute(
      'readonly',
    );
    expect(screen.getByDisplayValue(businessDetail.taxCode)).toHaveAttribute(
      'readonly',
    );
    expect(screen.getByDisplayValue(businessDetail.address)).toHaveAttribute(
      'readonly',
    );
    expect(
      screen.getByRole('combobox', { name: 'Khu công nghiệp trực thuộc' }),
    ).toBeDisabled();
  });

  it('reloads the report when the version is stale', async () => {
    const user = userEvent.setup();
    saveDraftMock.mockRejectedValue(
      new ApiError({
        status: 412,
        code: 'REPORT_EDIT_CONFLICT',
        message: 'Báo cáo đã được thay đổi bởi người dùng khác.',
      }),
    );
    render(<Step1GeneralProduction report={reportStepContext()} />);

    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(toast.error).toHaveBeenCalled();
  });

  it('marks fields rejected by the server', async () => {
    const user = userEvent.setup();
    saveDraftMock.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu không hợp lệ.',
        details: {
          issues: [{ path: 'phone', message: 'Tối đa 30 ký tự.' }],
        },
      }),
    );
    render(<Step1GeneralProduction report={reportStepContext()} />);

    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    expect(await screen.findByText('Tối đa 30 ký tự.')).toBeInTheDocument();
  });

  it('populates DOM inputs and allows saving draft after dev autofill', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_REPORT_DEV_AUTOFILL', 'true');
    const user = userEvent.setup();
    saveDraftMock.mockResolvedValue(detail(5));
    render(<Step1GeneralProduction report={reportStepContext()} />);

    await user.click(
      screen.getByRole('button', { name: /Điền mẫu bước này/i }),
    );

    const businessName = screen.getByLabelText(
      'Tên Đơn vị / Doanh nghiệp (DN)',
    ) as HTMLInputElement;
    const taxCode = screen.getByLabelText(
      'Mã số thuế / Mã số doanh nghiệp',
    ) as HTMLInputElement;
    const contactName = screen.getByLabelText(
      'Họ và tên người cung cấp thông tin',
    ) as HTMLInputElement;
    const capacityQuantity = screen.getByLabelText(
      'Giá trị công suất nhà máy',
    ) as HTMLInputElement;
    const gridElectricity = screen.getByLabelText(
      'Điện lưới quốc gia (EVN)',
    ) as HTMLInputElement;

    expect(businessName.value).not.toBe('');
    expect(taxCode.value).toMatch(/^\d{10}(\d{3})?$/);
    expect(contactName.value).not.toBe('');
    expect(Number(capacityQuantity.value)).toBeGreaterThan(0);
    expect(Number(gridElectricity.value)).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    await waitFor(() => expect(saveDraftMock).toHaveBeenCalledTimes(1));
    expect(saveDraftMock.mock.calls[0]![0].data).toMatchObject({
      businessName: businessName.value,
      taxCode: taxCode.value,
      contactName: contactName.value,
      capacityQuantity: Number(capacityQuantity.value),
      gridElectricityMonthly: Number(gridElectricity.value),
    });
  });
});
