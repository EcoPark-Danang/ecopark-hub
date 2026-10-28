'use client';

import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Alert, AlertDescription } from '@/components/ui/alert';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api/errors';

import { useConfirmPasswordReset } from '../hooks/useResetPassword';
import {
  type ResetPasswordFormInput,
  resetPasswordFormSchema,
} from '../schemas';

type ResetPasswordFormProps = {
  token: string;
  isValid?: boolean;
};

export function ResetPasswordForm({
  token,
  isValid = true,
}: ResetPasswordFormProps) {
  const confirmReset = useConfirmPasswordReset();
  const form = useForm<ResetPasswordFormInput>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (!isValid) {
    return (
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Liên kết không hợp lệ</h1>
          <CardDescription>
            Liên kết đã hết hạn hoặc đã được sử dụng. Hãy yêu cầu một liên kết
            mới.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full" variant="outline">
            <Link href="/quen-mat-khau">Gửi yêu cầu mới</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (confirmReset.isSuccess) {
    return (
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Mật khẩu đã được cập nhật</h1>
          <CardDescription>
            Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert aria-live="polite">
            <CircleCheck aria-hidden="true" className="size-4" />
            <AlertDescription>Đặt lại mật khẩu thành công.</AlertDescription>
          </Alert>
          <Button asChild className="w-full">
            <Link href="/dang-nhap">Đăng nhập</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const onSubmit = form.handleSubmit((values) => {
    confirmReset.mutate({ token, password: values.password });
  });

  const errorMessage = confirmReset.error
    ? confirmReset.error instanceof ApiError
      ? confirmReset.error.message
      : 'Không thể đặt lại mật khẩu. Liên kết có thể đã hết hạn.'
    : undefined;

  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-semibold">Tạo mật khẩu mới</h1>
        <CardDescription>
          Chọn mật khẩu riêng mà bạn chưa sử dụng cho tài khoản này.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="space-y-4" noValidate onSubmit={onSubmit}>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mật khẩu mới</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="new-password"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Tối thiểu 8 ký tự.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Xác nhận mật khẩu mới</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="new-password"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {errorMessage ? (
              <Alert aria-live="polite" variant="destructive">
                <CircleAlert aria-hidden="true" className="size-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}
            <Button
              className="w-full"
              disabled={confirmReset.isPending}
              type="submit"
            >
              {confirmReset.isPending ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
