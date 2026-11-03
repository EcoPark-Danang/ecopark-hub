'use client';

import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, CircleAlert, Mail, Phone, UserRound } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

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
import { PasswordInput } from '@/components/ui/password-input';
import { ApiError } from '@/lib/api/errors';

import { INDUSTRIAL_ZONES } from '../constants';
import { useRegister } from '../hooks/useRegister';
import {
  type BusinessRegisterInput,
  type StaffRegisterInput,
  businessRegisterSchema,
  staffRegisterSchema,
} from '../schemas';
import { PendingNotice } from './PendingNotice';

const selectClassName =
  'flex h-10 w-full rounded-md border border-input bg-transparent px-3.5 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50';

function FormError({ error }: { error: unknown }) {
  if (!error) {
    return null;
  }

  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" className="size-4" />
      <AlertDescription>
        {error instanceof ApiError
          ? error.message
          : 'Không thể gửi đăng ký. Vui lòng thử lại.'}
      </AlertDescription>
    </Alert>
  );
}

function BusinessRegisterForm() {
  const registerMutation = useRegister();
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const form = useForm<BusinessRegisterInput>({
    resolver: zodResolver(businessRegisterSchema),
    defaultValues: {
      accountType: 'business',
      companyName: '',
      taxCode: '',
      zoneId: '',
      contactName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  if (pendingEmail) {
    return <PendingNotice email={pendingEmail} />;
  }

  const onSubmit = form.handleSubmit((values) => {
    registerMutation.mutate(
      { ...values, zoneId: Number(values.zoneId) },
      {
        onSuccess: () => {
          setPendingEmail(values.email);
        },
      },
    );
  });

  return (
    <Form {...form}>
      <form className="space-y-4" noValidate onSubmit={onSubmit}>
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tên doanh nghiệp</FormLabel>
              <FormControl>
                <Input
                  placeholder="Công ty TNHH Minh Phát"
                  startIcon={<Building2 />}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="taxCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mã số thuế</FormLabel>
                <FormControl>
                  <Input
                    inputMode="numeric"
                    placeholder="0401234567"
                    startIcon={<Building2 />}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="zoneId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Khu công nghiệp</FormLabel>
                <FormControl>
                  <select className={selectClassName} {...field}>
                    <option value="">Chọn khu công nghiệp</option>
                    {INDUSTRIAL_ZONES.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name}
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
          name="contactName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Người liên hệ</FormLabel>
              <FormControl>
                <Input
                  placeholder="Nguyễn Minh"
                  startIcon={<UserRound />}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="email"
                    placeholder="contact@minhphat.vn"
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
                    placeholder="0901234567"
                    startIcon={<Phone />}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mật khẩu</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>Tối thiểu 8 ký tự.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormError error={registerMutation.error} />
        <Button
          className="w-full"
          disabled={registerMutation.isPending}
          type="submit"
        >
          {registerMutation.isPending ? 'Đang gửi...' : 'Gửi đăng ký'}
        </Button>
      </form>
    </Form>
  );
}

function StaffRegisterForm() {
  const registerMutation = useRegister();
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const form = useForm<StaffRegisterInput>({
    resolver: zodResolver(staffRegisterSchema),
    defaultValues: {
      accountType: 'staff',
      fullName: '',
      email: '',
      phone: '',
      requestedRole: 'officer',
      zoneId: '',
      password: '',
    },
  });
  const requestedRole = useWatch({
    control: form.control,
    name: 'requestedRole',
  });

  if (pendingEmail) {
    return <PendingNotice email={pendingEmail} />;
  }

  const onSubmit = form.handleSubmit((values) => {
    registerMutation.mutate(
      {
        ...values,
        zoneId: values.zoneId.length > 0 ? Number(values.zoneId) : null,
      },
      {
        onSuccess: () => {
          setPendingEmail(values.email);
        },
      },
    );
  });

  return (
    <Form {...form}>
      <form className="space-y-4" noValidate onSubmit={onSubmit}>
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Họ và tên</FormLabel>
              <FormControl>
                <Input
                  placeholder="Nguyễn Văn Kiểm"
                  startIcon={<UserRound />}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="email"
                    placeholder="canbo@ecopark.vn"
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
                    placeholder="0902345678"
                    startIcon={<Phone />}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="requestedRole"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vai trò đề nghị</FormLabel>
                <FormControl>
                  <select className={selectClassName} {...field}>
                    <option value="officer">Cán bộ quản lý</option>
                    <option value="viewer">Người xem</option>
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="zoneId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Khu công nghiệp</FormLabel>
                <FormControl>
                  <select
                    className={selectClassName}
                    disabled={requestedRole === 'viewer'}
                    {...field}
                  >
                    <option value="">Chọn khu công nghiệp</option>
                    {INDUSTRIAL_ZONES.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name}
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
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mật khẩu</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>Tối thiểu 8 ký tự.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormError error={registerMutation.error} />
        <Button
          className="w-full"
          disabled={registerMutation.isPending}
          type="submit"
        >
          {registerMutation.isPending ? 'Đang gửi...' : 'Gửi đăng ký'}
        </Button>
      </form>
    </Form>
  );
}

export function RegisterForm({
  accountType,
}: {
  accountType: 'business' | 'staff';
}) {
  return accountType === 'business' ? (
    <BusinessRegisterForm />
  ) : (
    <StaffRegisterForm />
  );
}
