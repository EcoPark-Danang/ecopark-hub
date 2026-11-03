'use client';

import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, CircleAlert, CircleCheck, Mail } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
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
import { ApiError } from '@/lib/api/errors';

import { useRequestPasswordReset } from '../hooks/useResetPassword';
import { type ForgotPasswordInput, forgotPasswordSchema } from '../schemas';

export function ForgotPasswordForm() {
  const requestReset = useRequestPasswordReset();
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { type: 'business', taxCode: '' },
  });
  const accountType = useWatch({ control: form.control, name: 'type' });
  const onSubmit = form.handleSubmit((input) => {
    requestReset.mutate(input);
  });

  if (requestReset.isSuccess) {
    return (
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Kiểm tra email của bạn</h1>
          <CardDescription>
            Nếu tài khoản tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi đến
            email đăng ký.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert aria-live="polite">
            <CircleCheck aria-hidden="true" className="size-4" />
            <AlertTitle>Yêu cầu đã được ghi nhận</AlertTitle>
            <AlertDescription>
              Vì lý do bảo mật, hệ thống không xác nhận tài khoản có tồn tại hay
              không.
            </AlertDescription>
          </Alert>
          <Button asChild className="w-full" variant="outline">
            <Link href="/dang-nhap">Quay lại đăng nhập</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-semibold">Đặt lại mật khẩu</h1>
        <CardDescription>
          Nhập thông tin đăng nhập để nhận liên kết đặt lại mật khẩu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="space-y-4" noValidate onSubmit={onSubmit}>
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
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="business">Doanh nghiệp</TabsTrigger>
                <TabsTrigger value="staff">Cán bộ</TabsTrigger>
              </TabsList>
            </Tabs>
            {accountType === 'business' ? (
              <FormField
                control={form.control}
                name="taxCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mã số thuế</FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="username"
                        inputMode="numeric"
                        placeholder="Ví dụ: 0401234567"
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
                  <FormItem>
                    <FormLabel>Email</FormLabel>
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
            )}
            {requestReset.error ? (
              <Alert aria-live="polite" variant="destructive">
                <CircleAlert aria-hidden="true" className="size-4" />
                <AlertDescription>
                  {requestReset.error instanceof ApiError
                    ? requestReset.error.message
                    : 'Không thể gửi yêu cầu. Vui lòng thử lại.'}
                </AlertDescription>
              </Alert>
            ) : null}
            <Button
              className="w-full"
              disabled={requestReset.isPending}
              type="submit"
            >
              {requestReset.isPending
                ? 'Đang gửi yêu cầu…'
                : 'Gửi liên kết đặt lại'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
