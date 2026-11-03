'use client';

import Image from 'next/image';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  CircleAlert,
  CircleCheck,
  Factory,
  IdCard,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Mail,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError } from '@/lib/api/errors';

import { useLogin } from '../hooks/useLogin';
import { type LoginInput, loginSchema } from '../schemas';

type LoginFormProps = {
  next?: string | null;
};

const inputClassName =
  'h-11 rounded border-transparent bg-surface-container-low pl-11 text-sm shadow-none focus-visible:bg-background dark:bg-[#273751] dark:focus-visible:bg-[#30415e]';
const ROLE_SELECTION_TOAST_ID = 'login-role-selection';

function showRoleSelectionToast(role: LoginInput['type']) {
  const message =
    role === 'business'
      ? 'Đã chọn chế độ: Doanh nghiệp / Cơ sở sản xuất'
      : 'Đã chọn chế độ: Cán bộ điều tra / Tổ công tác liên ngành';

  toast.success(message, {
    className: '!border-0 !bg-[#213145] !text-[#eaf1ff] !shadow-2xl',
    duration: 3500,
    icon: <CircleCheck className="size-6 text-[#8ff2c7]" />,
    id: ROLE_SELECTION_TOAST_ID,
    position: 'bottom-right',
  });
}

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
    <Card className="gap-0 overflow-hidden rounded-lg border-0 py-0 shadow-xl">
      <div className="h-1.5 w-full bg-linear-to-r from-primary via-primary/60 to-secondary" />
      <div className="flex flex-col gap-6 p-6 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex size-[52px] items-center justify-center rounded-full bg-primary/10 text-primary shadow-sm">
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
            Đăng nhập Hệ thống Khảo sát EIP
          </h1>
        </div>

        <Form {...form}>
          <form className="flex flex-col gap-4" noValidate onSubmit={onSubmit}>
            <Tabs
              value={loginType}
              onValueChange={(value) => {
                if (value === 'business') {
                  form.reset({ type: 'business', taxCode: '', password: '' });
                  showRoleSelectionToast('business');
                } else {
                  form.reset({ type: 'staff', email: '', password: '' });
                  showRoleSelectionToast('staff');
                }
              }}
            >
              <TabsList className="relative !h-auto flex w-full items-center overflow-hidden rounded-lg bg-surface-container-low p-1.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded bg-card shadow-sm transition-transform duration-200 ease-out dark:bg-[#2a3a56]"
                  style={{
                    transform:
                      loginType === 'staff' ? 'translateX(100%)' : undefined,
                  }}
                />
                <TabsTrigger
                  className="relative z-10 !h-auto flex-1 gap-1 rounded bg-transparent px-4 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-primary dark:text-[#9aa8c2] dark:hover:text-[#d9e3f0] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#4fc3b5]"
                  value="business"
                >
                  <Factory aria-hidden="true" className="size-[20px]" />
                  Doanh nghiệp
                </TabsTrigger>
                <TabsTrigger
                  className="relative z-10 !h-auto flex-1 gap-1 rounded bg-transparent px-4 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-transparent data-[state=active]:text-primary dark:text-[#9aa8c2] dark:hover:text-[#d9e3f0] dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#4fc3b5]"
                  value="staff"
                >
                  <IdCard aria-hidden="true" className="size-[20px]" />
                  Cán bộ quản lý
                </TabsTrigger>
              </TabsList>
            </Tabs>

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
                      Quên mật khẩu / Cấp lại mã PIN?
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
                  {login.error instanceof ApiError
                    ? login.error.message
                    : 'Không thể đăng nhập. Vui lòng thử lại.'}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="flex items-center justify-end gap-1 pt-1 text-primary">
              <LockKeyhole aria-hidden="true" className="size-3.5" />
              <span className="text-[11px] font-semibold">Mã hóa E2E</span>
            </div>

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

        <p className="pt-1 text-center text-xs text-muted-foreground">
          Hỗ trợ kích hoạt &amp; kỹ thuật:{' '}
          <a
            className="font-semibold text-primary hover:underline"
            href="tel:02363822555"
          >
            (0236) 3822 555
          </a>
        </p>
      </div>
    </Card>
  );
}
