'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, Phone, UserRound } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { toUserError } from '@/lib/api/error-presentation';
import { applyFieldIssues } from '@/lib/api/form-errors';

import { useUpdateProfile } from '../hooks/useProfile';
import {
  type ProfileUpdateInput,
  type ProfileUser,
  profileUpdateSchema,
} from '../schemas';

export function ProfileEditForm({ profile }: { profile: ProfileUser }) {
  const updateProfile = useUpdateProfile();
  const form = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: { fullName: profile.fullName, phone: profile.phone ?? '' },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const updated = await updateProfile.mutateAsync(values);
      form.reset({ fullName: updated.fullName, phone: updated.phone ?? '' });
    } catch (error) {
      const userError = toUserError(error, 'form');
      applyFieldIssues(form, userError.fieldIssues);
      if (userError.fieldIssues.length === 0) {
        form.setError('root', { message: userError.message });
      }
    }
  });
  const userError = updateProfile.isError
    ? toUserError(updateProfile.error, 'form')
    : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Chỉnh sửa hồ sơ</CardTitle>
        <CardDescription>
          Cập nhật họ tên và số điện thoại liên hệ.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="space-y-4" noValidate onSubmit={onSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Họ và tên</FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="name"
                        startIcon={<UserRound />}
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
            <div className="grid gap-1 text-sm sm:grid-cols-2">
              <span className="text-xs text-muted-foreground">Email</span>
              <span className="font-medium">{profile.email}</span>
            </div>
            {userError &&
            (userError.fieldIssues.length === 0 ||
              form.formState.errors.root?.message) ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" className="size-4" />
                <AlertDescription>{userError.message}</AlertDescription>
              </Alert>
            ) : null}
            <Button disabled={updateProfile.isPending} type="submit">
              {updateProfile.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
