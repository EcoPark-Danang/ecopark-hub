'use client';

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
import { ApiError } from '@/lib/api/errors';
import { cn } from '@/lib/utils';

import { useConfirmBusinessOnboarding } from '../hooks/useBusinessOnboarding';
import {
  type BusinessOnboardingFormInput,
  type BusinessPortal,
  businessOnboardingFormSchema,
} from '../schemas';

const selectClassName = cn(
  'h-10 w-full rounded-md border border-input bg-background px-3.5 text-sm shadow-xs',
  'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
  'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
);

export function BusinessOnboardingForm({
  business,
}: {
  business: BusinessPortal;
}) {
  const confirmOnboarding = useConfirmBusinessOnboarding();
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
      form.setError('root', {
        message:
          error instanceof ApiError
            ? error.message
            : 'Không thể xác nhận thông tin. Vui lòng thử lại.',
      });
    }
  });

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
            render={({ field }) => (
              <FormItem>
                <FormLabel>Trạng thái hoạt động</FormLabel>
                <FormControl>
                  <select className={selectClassName} {...field}>
                    <option value="active">Đang hoạt động</option>
                    <option value="temporarily_closed">Tạm ngừng</option>
                    <option value="closed">Đã đóng cửa</option>
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="reportCycleTypeId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Chu kỳ báo cáo</FormLabel>
                <FormControl>
                  <select className={selectClassName} {...field}>
                    <option value="">Chưa chọn</option>
                    {business.reportCycleTypes.map((cycle) => (
                      <option key={cycle.id} value={cycle.id.toString()}>
                        {cycle.name}
                      </option>
                    ))}
                  </select>
                </FormControl>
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
          <Button
            disabled={
              confirmOnboarding.isPending || form.formState.isSubmitting
            }
            type="submit"
            className="sm:min-w-44"
          >
            {confirmOnboarding.isPending || form.formState.isSubmitting
              ? 'Đang xác nhận…'
              : 'Xác nhận thông tin'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
