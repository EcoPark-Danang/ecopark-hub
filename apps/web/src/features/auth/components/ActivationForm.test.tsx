import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { activateAccount } from '../api/auth.api';
import { ActivationForm } from './ActivationForm';

const replace = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
}));

vi.mock('../api/auth.api', () => ({
  activateAccount: vi.fn(),
}));

const activateMock = vi.mocked(activateAccount);

function renderForm(
  props: Parameters<typeof ActivationForm>[0] = {
    token: 'a'.repeat(43),
    preview: {
      status: 'valid',
      accountType: 'business',
      maskedEmail: 'm***@example.com',
      recipient: {
        kind: 'business',
        name: 'Công ty Minh Phát',
        taxCode: '0401234567',
      },
    },
  },
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ActivationForm {...props} />
    </QueryClientProvider>,
  );
}

describe('ActivationForm', () => {
  afterEach(() => {
    activateMock.mockReset();
    replace.mockReset();
    refresh.mockReset();
  });

  it('renders invalid link card when preview status is invalid', () => {
    renderForm({
      token: 'invalid-token',
      preview: { status: 'invalid' },
    });

    expect(
      screen.getByRole('heading', { name: 'Liên kết không hợp lệ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Quay lại đăng nhập' }),
    ).toHaveAttribute('href', '/dang-nhap');
  });

  it('renders password guidance for a valid activation link', () => {
    renderForm();

    expect(screen.getByText('Tối thiểu 8 ký tự')).toBeInTheDocument();
    expect(screen.getByText('Chữ hoa & thường')).toBeInTheDocument();
    expect(screen.getByText('Chữ số hoặc ký tự #@!')).toBeInTheDocument();
  });

  it('renders business recipient metadata above the password fields', () => {
    renderForm();

    expect(screen.getByText('ĐƠN VỊ TIẾP NHẬN KÍCH HOẠT')).toBeInTheDocument();
    expect(screen.getByText('Công ty Minh Phát')).toBeInTheDocument();
    expect(screen.getByText('Mã số thuế: 0401234567')).toBeInTheDocument();
    expect(screen.getByText('m***@example.com')).toBeInTheDocument();
    expect(screen.getByText('Đã xác thực email')).toBeInTheDocument();
  });

  it('renders staff recipient metadata without a tax code', () => {
    renderForm({
      token: 'a'.repeat(43),
      preview: {
        status: 'valid',
        accountType: 'staff',
        maskedEmail: 'o***@danang.gov.vn',
        recipient: { kind: 'staff', name: 'Nguyễn Văn A' },
      },
    });

    expect(screen.getByText('TÀI KHOẢN CÁN BỘ')).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();
    expect(screen.getByText('o***@danang.gov.vn')).toBeInTheDocument();
    expect(screen.queryByText(/Mã số thuế/)).not.toBeInTheDocument();
  });

  it('does not render recipient metadata for an invalid activation preview', () => {
    renderForm({ token: 'invalid-token', preview: { status: 'invalid' } });

    expect(
      screen.queryByText('ĐƠN VỊ TIẾP NHẬN KÍCH HOẠT'),
    ).not.toBeInTheDocument();
  });

  it('renders an accessible mutation error', async () => {
    activateMock.mockRejectedValue(new Error('activation failed'));

    renderForm();

    fireEvent.change(screen.getByLabelText(/Mật khẩu mới/), {
      target: { value: 'StrongPassword-2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu mới/), {
      target: { value: 'StrongPassword-2026!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Kích hoạt tài khoản' }),
    );

    expect(
      await screen.findByText('Hệ thống đang gặp sự cố. Vui lòng thử lại sau.'),
    ).toBeInTheDocument();
  });

  it('disables repeat submission while activation is pending', async () => {
    let resolveActivation: ((value: unknown) => void) | undefined;
    const activationPromise = new Promise((resolve) => {
      resolveActivation = resolve;
    });
    activateMock.mockReturnValue(activationPromise as never);

    renderForm();

    expect(
      screen.getByRole('heading', { name: 'Kích hoạt tài khoản' }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Mật khẩu mới/), {
      target: { value: 'StrongPassword-2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu mới/), {
      target: { value: 'StrongPassword-2026!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Kích hoạt tài khoản' }),
    );

    expect(
      await screen.findByRole('button', { name: 'Đang kích hoạt…' }),
    ).toBeDisabled();
    expect(activateMock).toHaveBeenCalledTimes(1);
    expect(activateMock).toHaveBeenCalledWith({
      token: 'a'.repeat(43),
      password: 'StrongPassword-2026!',
    });

    resolveActivation?.({
      user: {
        id: 1,
        email: 'user@example.com',
        role: 'business',
        status: 'active',
        onboardingRequired: true,
      },
    });

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/doanh-nghiep/xac-nhan-thong-tin'),
    );
  });

  it('sends activated staff accounts to the admin home instead of business onboarding', async () => {
    activateMock.mockResolvedValue({
      user: {
        id: 2,
        email: 'officer@example.com',
        fullName: 'Nguyễn Văn A',
        role: 'officer',
        status: 'active',
        businessId: null,
        zoneIds: [1],
        onboardingRequired: false,
      },
    });

    renderForm({
      token: 'a'.repeat(43),
      preview: {
        status: 'valid',
        accountType: 'staff',
        maskedEmail: 'o***@example.com',
        recipient: { kind: 'staff', name: 'Nguyễn Văn A' },
      },
    });

    fireEvent.change(screen.getByLabelText(/Mật khẩu mới/), {
      target: { value: 'StrongPassword-2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu mới/), {
      target: { value: 'StrongPassword-2026!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Kích hoạt tài khoản' }),
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/quan-tri'));
    expect(replace).not.toHaveBeenCalledWith(
      '/doanh-nghiep/xac-nhan-thong-tin',
    );
  });
});
