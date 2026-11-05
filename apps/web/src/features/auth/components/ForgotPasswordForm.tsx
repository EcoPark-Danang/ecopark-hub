'use client';

import { useState } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  Building2,
  CircleAlert,
  CircleCheck,
  IdCard,
  LoaderCircle,
  Mail,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { siteConfig } from '@/config/site';
import { toUserError } from '@/lib/api/error-presentation';

import { useRequestPasswordReset } from '../hooks/useResetPassword';
import { type ForgotPasswordInput, forgotPasswordSchema } from '../schemas';

const inputClassName =
  'h-11 rounded border-transparent bg-surface-container-low pl-11 text-sm shadow-none focus-visible:bg-background dark:bg-[#273751] dark:focus-visible:bg-[#30415e]';

export function ForgotPasswordForm() {
  const requestReset = useRequestPasswordReset();
  const [successDismissed, setSuccessDismissed] = useState(false);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { type: 'business', taxCode: '' },
  });
  const accountType = useWatch({ control: form.control, name: 'type' });
  const onSubmit = form.handleSubmit((input) => {
    setSuccessDismissed(false);
    requestReset.mutate(input);
  });
  const resetFormState = () => {
    form.reset({ type: 'business', taxCode: '' });
    requestReset.reset();
    setSuccessDismissed(true);
  };

  if (requestReset.isSuccess && !successDismissed) {
    return (
      <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
        <ForgotAccent />
        <div className="flex flex-col gap-6 p-6 sm:p-10">
          <ForgotHeader
            title="Kiểm tra email của bạn"
            description="Nếu tài khoản tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi đến email đăng ký."
          />
          <Alert aria-live="polite" className="rounded-lg">
            <CircleCheck aria-hidden="true" className="size-4" />
            <AlertTitle>Yêu cầu đã được ghi nhận</AlertTitle>
            <AlertDescription>
              Vì lý do bảo mật, hệ thống không xác nhận tài khoản có tồn tại hay
              không.
            </AlertDescription>
          </Alert>
          <Button className="h-11 w-full rounded text-sm font-semibold" asChild>
            <Link href="/dang-nhap" onClick={resetFormState}>
              Quay lại đăng nhập
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <ForgotFooter />
        </div>
      </Card>
    );
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
      <ForgotAccent />
      <div className="flex flex-col gap-6 p-6 sm:p-10">
        <ForgotHeader
          title="Quên mật khẩu?"
          description="Nhập thông tin tài khoản để nhận liên kết đặt lại mật khẩu."
        />

        <div className="rounded-lg bg-surface-container-low p-4 text-sm text-muted-foreground">
          Chọn đúng loại tài khoản và nhập thông tin đã đăng ký. Liên kết đặt
          lại mật khẩu sẽ được gửi qua email.
        </div>

        <Form {...form}>
          <form className="flex flex-col gap-4" noValidate onSubmit={onSubmit}>
            <Tabs
              value={accountType}
              onValueChange={(value) => {
                if (value === 'business') {
                  form.reset({ type: 'business', taxCode: '' });
                } else {
                  form.reset({ type: 'staff', email: '' });
                }
              }}
            >
              <TabsList className="relative !h-auto flex w-full items-center overflow-hidden rounded-lg bg-surface-container-low p-1.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded bg-card shadow-sm transition-transform duration-200 ease-out dark:bg-[#2a3a56]"
                  style={{
                    transform:
                      accountType === 'staff' ? 'translateX(100%)' : undefined,
                  }}
                />
                <TabsTrigger
                  className="relative z-10 !h-auto flex-1 gap-1 rounded bg-transparent px-4 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-primary dark:text-[#9aa8c2] dark:hover:text-[#d9e3f0] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#4fc3b5]"
                  value="business"
                >
                  <Building2 aria-hidden="true" className="size-5" />
                  Doanh nghiệp
                </TabsTrigger>
                <TabsTrigger
                  className="relative z-10 !h-auto flex-1 gap-1 rounded bg-transparent px-4 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-primary dark:text-[#9aa8c2] dark:hover:text-[#d9e3f0] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#4fc3b5]"
                  value="staff"
                >
                  <IdCard aria-hidden="true" className="size-5" />
                  Cán bộ quản lý
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {accountType === 'business' ? (
              <FormField
                control={form.control}
                name="taxCode"
                render={({ field }) => (
                  <FormItem className="gap-1.5">
                    <FormLabel className="text-sm font-semibold">
                      Mã số thuế / Tài khoản{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="username"
                        className={inputClassName}
                        inputMode="numeric"
                        placeholder="Ví dụ: 0400123456 hoặc 0400123456-001"
                        startIcon={<Building2 />}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="gap-1.5">
                    <FormLabel className="text-sm font-semibold">
                      Email{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="email"
                        className={inputClassName}
                        placeholder="ten@ecopark.vn"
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
            )}

            {requestReset.error ? (
              <Alert
                aria-live="polite"
                className="rounded-lg"
                variant="destructive"
              >
                <CircleAlert aria-hidden="true" className="size-4" />
                <AlertDescription>
                  {toUserError(requestReset.error, 'form').message}
                </AlertDescription>
              </Alert>
            ) : null}

            <Button
              className="mt-1 h-11 w-full rounded text-sm font-semibold shadow-md active:scale-[0.99]"
              disabled={requestReset.isPending}
              type="submit"
            >
              {requestReset.isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-5 animate-spin"
                />
              ) : (
                <Mail aria-hidden="true" className="size-5" />
              )}
              {requestReset.isPending
                ? 'Đang gửi yêu cầu…'
                : 'Gửi liên kết đặt lại'}
              {!requestReset.isPending ? (
                <ArrowRight aria-hidden="true" className="size-4" />
              ) : null}
            </Button>
          </form>
        </Form>

        <p className="pt-1 text-center text-xs text-muted-foreground">
          Nhớ mật khẩu rồi?{' '}
          <Link
            className="font-semibold text-primary hover:underline"
            href="/dang-nhap"
            onClick={resetFormState}
          >
            Đăng nhập ngay
          </Link>
        </p>

        <ForgotFooter />
      </div>
    </Card>
  );
}

function ForgotAccent() {
  return (
    <div className="h-1.5 w-full bg-linear-to-r from-primary via-primary/60 to-secondary" />
  );
}

function ForgotHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mb-3 flex size-[52px] items-center justify-center rounded-full bg-primary/10 text-primary shadow-sm ring-1 ring-primary/15 dark:bg-primary/15 dark:ring-primary/30">
        <Image
          alt="Ecopark Hub"
          className="size-8 object-contain dark:hidden"
          height={283}
          priority
          src="/logo-light.png"
          width={290}
        />
        <Image
          alt=""
          className="hidden size-8 object-contain dark:block"
          height={283}
          src="/logo-dark.png"
          width={290}
        />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        {title}
      </h1>
      <CardDescription className="mt-1 text-center">
        {description}
      </CardDescription>
    </div>
  );
}

function ForgotFooter() {
  return (
    <div className="-mx-6 -mb-6 flex flex-col items-center gap-1 border-t bg-surface-container-low/50 p-4 text-center text-[11px] text-muted-foreground sm:-mx-10 sm:-mb-10">
      <div className="flex items-center gap-1">
        <CircleCheck aria-hidden="true" className="size-3.5" />
        <span>Mã hóa bảo vệ tiêu chuẩn dữ liệu định danh EIP TP Đà Nẵng</span>
      </div>
      <span>
        Hỗ trợ kỹ thuật:{' '}
        <a
          className="font-semibold text-foreground"
          href={siteConfig.supportPhoneHref}
        >
          {siteConfig.supportPhone}
        </a>{' '}
        <span aria-hidden="true">•</span> hotro@eipdanang.vn
      </span>
    </div>
  );
}
