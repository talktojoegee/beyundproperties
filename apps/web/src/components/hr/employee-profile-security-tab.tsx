'use client';

import { useChangePassword } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from '@saas/validation';
import { Button, Card, CardBody, Input, Label } from '@saas/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

export function EmployeeProfileSecurityTab() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  async function onSubmit(values: ChangePasswordInput) {
    setError(null);
    setSuccess(null);
    try {
      const result = await changePassword.mutateAsync(values);
      setSuccess(result.message);
      reset();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to change password',
      );
    }
  }

  return (
    <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
      <CardBody className="p-0">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
            <Lock className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </span>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Security
            </h3>
            <p className="text-sm text-slate-500">
              Update your account password
            </p>
          </div>
        </div>

        <form className="space-y-4 p-5" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label htmlFor="currentPassword">Current password</Label>
            <Input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your current password"
              {...register('currentPassword')}
            />
            {errors.currentPassword ? (
              <p className="mt-1 text-sm text-red-600">
                {errors.currentPassword.message}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters with upper, lower, and number"
              {...register('newPassword')}
            />
            {errors.newPassword ? (
              <p className="mt-1 text-sm text-red-600">
                {errors.newPassword.message}
              </p>
            ) : null}
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {success ? (
            <p className="text-sm text-emerald-600">{success}</p>
          ) : null}

          <Button
            type="submit"
            disabled={isSubmitting || changePassword.isPending}
          >
            Change password
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
