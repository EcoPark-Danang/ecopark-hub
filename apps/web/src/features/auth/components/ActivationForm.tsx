'use client';

import { zodResolver } from '@hookform/resolvers/zod';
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api/errors';

import { useActivateAccount } from '../hooks/useActivation';
import {
  type ActivationPreview,
  type ActivationRequestInput,
  activationRequestSchema,
} from '../schemas';

type ActivationFormProps = {
  token: string;
  preview?: ActivationPreview;
};

export function ActivationForm({ token, preview }: ActivationFormProps) {
  const activateAccount = useActivateAccount();
  const form = useForm<ActivationRequestInput>({
    resolver: zodResolver(activationRequestSchema),
    defaultValues: { token, password: '', confirmPassword: '' },
  });

  if (preview?.status === 'invalid') {
    return (
      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold">Liên kết không hợp lệ</h1>
          <CardDescription>
            Liên kết đã hết hạn hoặc không còn sử dụng được. Vui lòng liên hệ
            quản trị viên để được gửi lại lời mời.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const onSubmit = form.handleSubmit((values) => {
    activateAccount.mutate(values);
  });

  const errorMessage = activateAccount.error
    ? activateAccount.error instanceof ApiError
      ? activateAccount.error.message
      : 'Không thể kích hoạt tài khoản. Vui lòng thử lại hoặc liên hệ quản trị viên.'
    : undefined;

  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-semibold">Kích hoạt tài khoản</h1>
        <CardDescription>
          Tạo mật khẩu cho tài khoản {preview?.maskedEmail ?? ''}.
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
                  <FormLabel>Mật khẩu</FormLabel>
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
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Xác nhận mật khẩu</FormLabel>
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
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}
            <Button
              className="w-full"
              disabled={activateAccount.isPending}
              type="submit"
            >
              {activateAccount.isPending
                ? 'Đang kích hoạt…'
                : 'Kích hoạt tài khoản'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
