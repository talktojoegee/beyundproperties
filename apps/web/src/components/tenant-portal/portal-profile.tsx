'use client';

import {
  useChangePortalPassword,
  useTenantPortalHome,
  useUpdatePortalProfile,
} from '../../lib/tenant-portal';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { FormEvent, useEffect, useState } from 'react';

export function TenantPortalProfilePage() {
  const { data: home, isLoading } = useTenantPortalHome();
  const updateProfile = useUpdatePortalProfile();
  const changePassword = useChangePortalPassword();
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    if (!home?.resident) return;
    setPhone(home.resident.phone ?? '');
    setAlternatePhone(home.resident.alternatePhone ?? '');
  }, [home?.resident]);

  async function handleProfile(event: FormEvent) {
    event.preventDefault();
    try {
      await updateProfile.mutateAsync({ phone, alternatePhone });
      notifyTransactionSuccess('Contact details updated');
    } catch (error) {
      notifyTransactionError(
        'Could not update profile',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      notifyTransactionSuccess('Password updated');
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      notifyTransactionError(
        'Could not change password',
        error instanceof ApiError ? error.message : undefined,
      );
    }
  }

  if (isLoading || !home) {
    return (
      <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    );
  }

  const { resident } = home;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Name and email are managed by your property manager. You can keep
          phone numbers and your portal password up to date.
        </p>
      </div>

      <Card>
        <CardHeader title="Account" />
        <CardBody>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Name
              </dt>
              <dd className="mt-1 text-sm">
                {resident.firstName} {resident.lastName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Email
              </dt>
              <dd className="mt-1 text-sm">{resident.email || '—'}</dd>
            </div>
          </dl>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Contact numbers" />
        <CardBody>
          <form onSubmit={handleProfile} className="space-y-4">
            <Input
              label="Phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            <Input
              label="Alternate phone"
              value={alternatePhone}
              onChange={(event) => setAlternatePhone(event.target.value)}
            />
            <Button type="submit" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? 'Saving…' : 'Save contact details'}
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Change password" />
        <CardBody>
          <form onSubmit={handlePassword} className="space-y-4">
            <Input
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
            <p className="text-xs text-slate-500">
              Use at least 8 characters with an uppercase letter, a lowercase
              letter, and a number.
            </p>
            <Button
              type="submit"
              disabled={
                changePassword.isPending ||
                !currentPassword ||
                newPassword.length < 8
              }
            >
              {changePassword.isPending ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
