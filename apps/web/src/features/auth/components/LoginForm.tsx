'use client';

import Image from 'next/image';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  CircleAlert,
  LoaderCircle,
  LogIn,
  Mail,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { toUserError } from '@/lib/api/error-presentation';

import { useLogin } from '../hooks/useLogin';
import { type LoginInput, loginSchema } from '../schemas';
import { AccountTypeTabs } from './AccountTypeTabs';
import { useAuthRole } from './AuthRoleProvider';
import { AuthSupportFooter } from './AuthSupportFooter';
import { showRoleSelectionToast } from './RoleSelectionToast';

type LoginFormProps = {
  next?: string | null;
};

const inputClassName =
  'h-11 rounded border-transparent bg-surface-container-low pl-11 text-sm shadow-none focus-visible:bg-background dark:bg-[#273751] dark:focus-visible:bg-[#30415e]';
export function LoginForm({ next = null }: LoginFormProps) {
  const login = useLogin(next);
  const { accountType, setAccountType } = useAuthRole();
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues:
      accountType === 'staff'
        ? { type: 'staff', email: '', password: '' }
        : { type: 'business', taxCode: '', password: '' },
  });
  const loginType = useWatch({ control: form.control, name: 'type' });

  const onSubmit = form.handleSubmit((values) => {
    login.mutate(values);
  });

  return (
    <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
      <div className="h-1.5 w-full bg-linear-to-r from-primary via-primary/60 to-secondary" />
      <div className="flex flex-col gap-6 p-6 sm:p-10">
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
            Đăng nhập
          </h1>
        </div>

        <Form {...form}>
          <form className="flex flex-col gap-4" noValidate onSubmit={onSubmit}>
            <AccountTypeTabs
              value={loginType}
              onValueChange={(value) => {
                if (value === 'business') {
                  form.reset({ type: 'business', taxCode: '', password: '' });
                  setAccountType('business');
                  showRoleSelectionToast('business');
                } else {
                  form.reset({ type: 'staff', email: '', password: '' });
                  setAccountType('staff');
                  showRoleSelectionToast('staff');
                }
              }}
            />

            {loginType === 'business' ? (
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

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <FormLabel className="text-sm font-semibold">
                      Mật khẩu truy cập{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </FormLabel>
                    <Link
                      className="shrink-0 text-[11px] font-semibold text-primary hover:underline"
                      href="/quen-mat-khau"
                    >
                      Quên mật khẩu
                    </Link>
                  </div>
                  <FormControl>
                    <PasswordInput
                      autoComplete="current-password"
                      className={inputClassName}
                      placeholder="••••••••••••"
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
                  {toUserError(login.error, 'login').message}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="pt-1">
              <Button
                className="h-11 w-full rounded text-sm font-semibold shadow-md active:scale-[0.99]"
                disabled={login.isPending}
                type="submit"
              >
                {login.isPending ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-5 animate-spin"
                  />
                ) : (
                  <LogIn aria-hidden="true" className="size-5" />
                )}
                {login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </Button>
            </div>
          </form>
        </Form>

        <AuthSupportFooter />
      </div>
    </Card>
  );
}
