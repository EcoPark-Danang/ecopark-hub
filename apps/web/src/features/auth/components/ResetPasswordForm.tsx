'use client';

import { useMemo } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  KeyRound,
  LoaderCircle,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { PasswordInput } from '@/components/ui/password-input';
import { siteConfig } from '@/config/site';
import { toUserError } from '@/lib/api/error-presentation';

import { useConfirmPasswordReset } from '../hooks/useResetPassword';
import {
  type ResetPasswordFormInput,
  resetPasswordFormSchema,
} from '../schemas';

type ResetPasswordFormProps = {
  token: string;
  isValid?: boolean;
};

const passwordInputClassName =
  'h-11 rounded border-transparent bg-surface-container-low pl-11 text-sm shadow-none focus-visible:bg-background dark:bg-[#273751] dark:focus-visible:bg-[#30415e]';

export function ResetPasswordForm({
  token,
  isValid = true,
}: ResetPasswordFormProps) {
  const confirmReset = useConfirmPasswordReset();
  const form = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const passwordRules = useMemo(
    () => ({
      length: password.length >= 8,
      case: /[A-Z]/.test(password) && /[a-z]/.test(password),
      numberOrSymbol: /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    }),
    [password],
  );

  if (!isValid) {
    return (
      <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
        <ResetAccent />
        <div className="flex flex-col gap-6 p-6 sm:p-10">
          <ResetHeader
            title="Liên kết không hợp lệ"
            description="Liên kết đã hết hạn hoặc đã được sử dụng. Hãy yêu cầu một liên kết mới."
          />
          <Button className="h-11 w-full rounded text-sm font-semibold" asChild>
            <Link href="/quen-mat-khau">Gửi yêu cầu mới</Link>
          </Button>
        </div>
      </Card>
    );
  }

  if (confirmReset.isSuccess) {
    return (
      <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
        <ResetAccent />
        <div className="flex flex-col gap-6 p-6 sm:p-10">
          <ResetHeader
            title="Mật khẩu đã được cập nhật"
            description="Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ."
          />
          <Alert aria-live="polite" className="rounded-lg">
            <CircleCheck aria-hidden="true" className="size-4" />
            <AlertDescription>Đặt lại mật khẩu thành công.</AlertDescription>
          </Alert>
          <Button className="h-11 w-full rounded text-sm font-semibold" asChild>
            <Link href="/dang-nhap">Đăng nhập</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const onSubmit = form.handleSubmit((values) => {
    confirmReset.mutate({ token, password: values.password });
  });

  const errorMessage = confirmReset.error
    ? toUserError(confirmReset.error, 'form').message
    : undefined;

  return (
    <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
      <ResetAccent />
      <div className="flex flex-col gap-6 p-6 sm:p-10">
        <ResetHeader
          title="Đặt lại mật khẩu"
          description="Chọn mật khẩu riêng mà bạn chưa sử dụng cho tài khoản này."
        />

        <div className="rounded-lg bg-surface-container-low p-4 text-sm text-muted-foreground">
          Mật khẩu mới cần có ít nhất 8 ký tự. Nên kết hợp chữ hoa, chữ thường,
          số hoặc ký hiệu để tăng độ an toàn.
        </div>

        <Form {...form}>
          <form className="flex flex-col gap-4" noValidate onSubmit={onSubmit}>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="gap-1.5">
                  <FormLabel className="text-sm font-semibold">
                    Mật khẩu mới{' '}
                    <span aria-hidden="true" className="text-destructive">
                      *
                    </span>
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      className={passwordInputClassName}
                      placeholder="Nhập mật khẩu mới"
                      {...field}
                    />
                  </FormControl>
                  <PasswordRules rules={passwordRules} />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="gap-1.5">
                  <FormLabel className="text-sm font-semibold">
                    Xác nhận mật khẩu mới{' '}
                    <span aria-hidden="true" className="text-destructive">
                      *
                    </span>
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      autoComplete="new-password"
                      className={passwordInputClassName}
                      placeholder="Nhập lại mật khẩu mới"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {errorMessage ? (
              <Alert
                aria-live="polite"
                className="rounded-lg"
                variant="destructive"
              >
                <CircleAlert aria-hidden="true" className="size-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <Button
              className="mt-1 h-11 w-full rounded text-sm font-semibold shadow-md active:scale-[0.99]"
              disabled={confirmReset.isPending}
              type="submit"
            >
              {confirmReset.isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-5 animate-spin"
                />
              ) : (
                <KeyRound aria-hidden="true" className="size-5" />
              )}
              {confirmReset.isPending ? 'Đang cập nhật…' : 'Đặt lại mật khẩu'}
              {!confirmReset.isPending ? (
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
          >
            Đăng nhập ngay
          </Link>
        </p>

        <ResetFooter />
      </div>
    </Card>
  );
}

function ResetAccent() {
  return (
    <div className="h-1.5 w-full bg-linear-to-r from-primary via-primary/60 to-secondary" />
  );
}

function ResetHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mb-3 flex size-[52px] items-center justify-center rounded-full bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20 dark:bg-primary/15 dark:ring-primary/30">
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

function PasswordRules({
  rules,
}: {
  rules: { length: boolean; case: boolean; numberOrSymbol: boolean };
}) {
  const items = [
    ['Tối thiểu 8 ký tự', rules.length],
    ['Chữ hoa & thường', rules.case],
    ['Chữ số hoặc ký tự #@!', rules.numberOrSymbol],
  ] as const;

  return (
    <div
      aria-live="polite"
      className="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-3 sm:gap-2"
    >
      {items.map(([label, passed]) => (
        <div
          className={
            passed
              ? 'flex items-center gap-1.5 text-primary'
              : 'flex items-center gap-1.5 text-muted-foreground'
          }
          key={label}
        >
          {passed ? (
            <CircleCheck aria-hidden="true" className="size-3.5" />
          ) : (
            <span
              aria-hidden="true"
              className="size-3.5 rounded-full border border-current"
            />
          )}
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

function ResetFooter() {
  return (
    <div className="-mx-6 -mb-6 flex flex-col items-center gap-1 border-t bg-surface-container-low/50 p-4 text-center text-[11px] text-muted-foreground sm:-mx-10 sm:-mb-10">
      <div className="flex items-center gap-1">
        <KeyRound aria-hidden="true" className="size-3.5" />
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
