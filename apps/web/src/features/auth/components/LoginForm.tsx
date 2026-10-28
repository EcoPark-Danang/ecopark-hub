'use client';

import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError } from '@/lib/api/errors';

import { useLogin } from '../hooks/useLogin';
import { type LoginInput, loginSchema } from '../schemas';

type LoginFormProps = {
  next?: string | null;
};

export function LoginForm({ next = null }: LoginFormProps) {
  const login = useLogin(next);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      type: 'business',
      taxCode: '',
      password: '',
    },
  });
  const loginType = useWatch({ control: form.control, name: 'type' });

  const onSubmit = form.handleSubmit((values) => {
    login.mutate(values);
  });

  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">Đăng nhập</h1>
        <CardDescription>
          Sử dụng tài khoản nội bộ hoặc tài khoản doanh nghiệp đã được phê
          duyệt.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="space-y-4" noValidate onSubmit={onSubmit}>
            <Tabs
              value={loginType}
              onValueChange={(value) => {
                if (value === 'business') {
                  form.reset({ type: 'business', taxCode: '', password: '' });
                } else {
                  form.reset({ type: 'staff', email: '', password: '' });
                }
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="business">Doanh nghiệp</TabsTrigger>
                <TabsTrigger value="staff">Cán bộ</TabsTrigger>
              </TabsList>
            </Tabs>
            {loginType === 'business' ? (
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
                        placeholder="0401234567"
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
                        placeholder="ten@ecopark.vn"
                        spellCheck={false}
                        type="email"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mật khẩu</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="current-password"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {login.isError ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" className="size-4" />
                <AlertDescription>
                  {login.error instanceof ApiError
                    ? login.error.message
                    : 'Không thể đăng nhập. Vui lòng thử lại.'}
                </AlertDescription>
              </Alert>
            ) : null}
            <Button className="w-full" disabled={login.isPending} type="submit">
              {login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </Button>
          </form>
        </Form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Chưa có mật khẩu hoặc quên mật khẩu?{' '}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            href="/quen-mat-khau"
          >
            Đặt lại mật khẩu
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
