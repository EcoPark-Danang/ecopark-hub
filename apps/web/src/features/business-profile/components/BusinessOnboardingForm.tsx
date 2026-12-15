'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  CircleAlert,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  cycleLockedMessage,
  cycleLockedYearFromError,
  toUserError,
} from '@/lib/api/error-presentation';
import { applyFieldIssues } from '@/lib/api/form-errors';

import { useConfirmBusinessOnboarding } from '../hooks/useBusinessOnboarding';
import {
  type BusinessOnboardingFormInput,
  type BusinessPortal,
  businessOnboardingFormSchema,
} from '../schemas';

const BUSINESS_INFORMATION_PATH = '/doanh-nghiep/thong-tin' as Route;
const EDIT_BUSINESS_INFORMATION_PATH = '/doanh-nghiep/thong-tin/chinh-sua';

export function BusinessOnboardingForm({
  business,
}: {
  business: BusinessPortal;
}) {
  const pathname = usePathname();
  const isEditPath =
    pathname === EDIT_BUSINESS_INFORMATION_PATH ||
    pathname?.startsWith(`${EDIT_BUSINESS_INFORMATION_PATH}/`) === true;

  let submitLabel: string;
  let pendingLabel: string;
  let redirectTo: Route;
  let successMessage: string | undefined;

  if (isEditPath) {
    submitLabel = 'Lưu thay đổi';
    pendingLabel = 'Đang lưu...';
    redirectTo = BUSINESS_INFORMATION_PATH;
    successMessage = 'Đã cập nhật thông tin doanh nghiệp.';
  } else {
    submitLabel = 'Xác nhận thông tin';
    pendingLabel = 'Đang xác nhận…';
    redirectTo = '/doanh-nghiep' as Route;
    successMessage = undefined;
  }

  const confirmOnboarding = useConfirmBusinessOnboarding({
    redirectTo,
    ...(successMessage ? { successMessage } : {}),
  });
  const lockedCycleYear = business.reportCycleLockedYear;
  const cycleLocked = lockedCycleYear !== null;
  const form = useForm<BusinessOnboardingFormInput>({
    resolver: zodResolver(businessOnboardingFormSchema),
    defaultValues: {
      name: business.name,
      email: business.email,
      phone: business.phone,
      address: business.address,
      operatingStatus: business.operatingStatus,
      isFdi: business.isFdi,
      reportCycleTypeId: business.reportCycleTypeId?.toString() ?? '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await confirmOnboarding.mutateAsync({
        ...values,
        reportCycleTypeId:
          values.reportCycleTypeId.length > 0
            ? Number(values.reportCycleTypeId)
            : null,
      });
    } catch (error) {
      const lockedYear = cycleLockedYearFromError(
        error,
        business.reportCycleLockedYear,
      );
      if (lockedYear !== null) {
        form.setError('reportCycleTypeId', {
          message: cycleLockedMessage(lockedYear),
        });
        return;
      }
      const userError = toUserError(error, 'form');
      applyFieldIssues(form, userError.fieldIssues);
      if (userError.fieldIssues.length === 0) {
        form.setError('root', { message: userError.message });
      }
    }
  });

  const isSubmitting =
    confirmOnboarding.isPending || form.formState.isSubmitting;

  return (
    <Form {...form}>
      <form className="space-y-6" noValidate onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Tên doanh nghiệp</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="organization"
                    startIcon={<Building2 />}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormItem>
            <FormLabel htmlFor="onboarding-tax-code">Mã số thuế</FormLabel>
            <Input
              readOnly
              id="onboarding-tax-code"
              className="bg-muted"
              endIcon={<LockKeyhole aria-hidden="true" />}
              value={business.taxCode}
            />
            <FormDescription>Thông tin do Ecopark Hub quản lý.</FormDescription>
          </FormItem>
          <FormItem>
            <FormLabel htmlFor="onboarding-zone">Khu công nghiệp</FormLabel>
            <Input
              readOnly
              id="onboarding-zone"
              className="bg-muted"
              endIcon={<LockKeyhole aria-hidden="true" />}
              value={business.zone.name}
            />
            <FormDescription>
              Liên hệ quản trị viên nếu cần sửa.
            </FormDescription>
          </FormItem>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email liên hệ</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="email"
                    spellCheck={false}
                    startIcon={<Mail />}
                    type="email"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Số điện thoại</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="tel"
                    inputMode="tel"
                    startIcon={<Phone />}
                    type="tel"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Địa chỉ</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="street-address"
                    startIcon={<MapPin />}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="operatingStatus"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Trạng thái hoạt động</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger aria-invalid={Boolean(fieldState.error)}>
                      <SelectValue placeholder="Chọn trạng thái" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="active">Đang hoạt động</SelectItem>
                    <SelectItem value="temporarily_closed">
                      Tạm ngừng
                    </SelectItem>
                    <SelectItem value="closed">Đã đóng cửa</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="reportCycleTypeId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Chu kỳ báo cáo</FormLabel>
                <Select
                  disabled={cycleLocked}
                  value={field.value || 'none'}
                  onValueChange={(value) =>
                    field.onChange(value === 'none' ? '' : value)
                  }
                >
                  <FormControl>
                    <SelectTrigger aria-invalid={Boolean(fieldState.error)}>
                      <SelectValue placeholder="Chưa chọn" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">Chưa chọn</SelectItem>
                    {business.reportCycleTypes.map((cycle) => (
                      <SelectItem key={cycle.id} value={cycle.id.toString()}>
                        {cycle.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {lockedCycleYear !== null ? (
                  <FormDescription>
                    {cycleLockedMessage(lockedCycleYear)}
                  </FormDescription>
                ) : null}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="isFdi"
          render={({ field }) => (
            <FormItem>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border p-3">
                <input
                  checked={field.value}
                  className="size-4 accent-primary"
                  name={field.name}
                  type="checkbox"
                  onBlur={field.onBlur}
                  onChange={field.onChange}
                  ref={field.ref}
                />
                <span className="text-sm font-medium">
                  Doanh nghiệp có vốn đầu tư nước ngoài (FDI)
                </span>
              </label>
            </FormItem>
          )}
        />
        {form.formState.errors.root?.message ? (
          <Alert aria-live="polite" variant="destructive">
            <CircleAlert aria-hidden="true" className="size-4" />
            <AlertDescription>
              {form.formState.errors.root.message}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {isEditPath ? (
            <Button asChild type="button" variant="outline">
              <Link href={BUSINESS_INFORMATION_PATH}>Hủy</Link>
            </Button>
          ) : null}
          <Button disabled={isSubmitting} type="submit" className="sm:min-w-44">
            {isSubmitting ? pendingLabel : submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}
