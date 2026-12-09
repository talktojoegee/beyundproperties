'use client';

import { ADDON_SLUGS } from '@saas/constants';
import {
  useAddonAccess,
  useBulkSmsSenderIds,
  useSendTenantReminder,
} from '@saas/hooks';
import { LeaseDto } from '@saas/types';
import {
  Button,
  Dialog,
  SearchableSelect,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { formatLeaseAmount } from './tenancy-shared';

const REMINDER_TYPE_OPTIONS = [
  { value: 'rent_due', label: 'Rent balance due' },
  { value: 'renewal', label: 'Lease renewal' },
  { value: 'welcome', label: 'Welcome / move-in' },
] as const;

const CHANNEL_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'both', label: 'Email + SMS' },
] as const;

type ReminderType = (typeof REMINDER_TYPE_OPTIONS)[number]['value'];
type ReminderChannel = (typeof CHANNEL_OPTIONS)[number]['value'];

export function SendTenantReminderDialog({
  residentId,
  tenantName,
  leases,
  open,
  onOpenChange,
  initialChannel = 'email',
}: {
  residentId: string;
  tenantName: string;
  leases: LeaseDto[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialChannel?: ReminderChannel;
}) {
  const [type, setType] = useState<ReminderType>('rent_due');
  const [channel, setChannel] = useState<ReminderChannel>(initialChannel);
  const [leaseId, setLeaseId] = useState('');
  const [senderId, setSenderId] = useState('');

  const sendReminder = useSendTenantReminder();
  const { hasAccess: hasBulkSms, isLoading: bulkSmsLoading } = useAddonAccess(
    ADDON_SLUGS.BULK_SMS,
  );
  const smsChannel = channel === 'sms' || channel === 'both';
  const smsBlocked = !bulkSmsLoading && !hasBulkSms;
  const senderIdsQuery = useBulkSmsSenderIds(open && hasBulkSms && !smsBlocked);

  const approvedSenders = useMemo(
    () =>
      (senderIdsQuery.data ?? []).filter(
        (row) => String(row.status).toUpperCase() === 'APPROVED',
      ),
    [senderIdsQuery.data],
  );

  const senderOptions = approvedSenders.map((row) => ({
    value: row.senderId,
    label: row.senderId,
  }));

  const leaseOptions = leases.map((lease) => ({
    value: lease.id,
    label: `${lease.unitNumber} · ${lease.status} · Bal ${formatLeaseAmount(lease.balanceDue)}`,
  }));

  useEffect(() => {
    if (!open) return;
    setType('rent_due');
    setChannel(initialChannel);
    setSenderId('');
    const preferred =
      leases.find((lease) => lease.status === 'active') ?? leases[0];
    setLeaseId(preferred?.id ?? '');
  }, [open, leases, initialChannel]);

  useEffect(() => {
    if (smsBlocked && smsChannel) {
      setChannel('email');
    }
  }, [smsBlocked, smsChannel]);

  useEffect(() => {
    if (!smsChannel || !approvedSenders.length) return;
    if (senderId && approvedSenders.some((row) => row.senderId === senderId)) {
      return;
    }
    setSenderId(approvedSenders[0]?.senderId ?? '');
  }, [smsChannel, approvedSenders, senderId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (smsBlocked && smsChannel) {
      notifyTransactionError(
        'Bulk SMS required',
        'Install the free Bulk SMS addon and top up your SMS wallet (Bulk SMS → Wallet) before sending SMS.',
      );
      return;
    }

    if (smsChannel && !senderId) {
      notifyTransactionError(
        'Sender ID required',
        'Approve a sender ID under Bulk SMS → Sender IDs, then choose it here.',
      );
      return;
    }

    try {
      const result = await sendReminder.mutateAsync({
        residentId,
        input: {
          type,
          channel,
          leaseId: leaseId || undefined,
          senderId: smsChannel ? senderId : undefined,
        },
      });

      const parts: string[] = [];
      if (result.emailSent) parts.push('email sent');
      if (result.smsSent || result.smsQueued) parts.push('SMS sent');
      notifyTransactionSuccess(
        'Reminder sent',
        parts.length
          ? `Reminder for ${tenantName}: ${parts.join(', ')}.`
          : `Reminder prepared for ${tenantName}.`,
      );
      onOpenChange(false);
    } catch (error) {
      notifyTransactionError(
        'Could not send reminder',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => onOpenChange(false)}
      title="Send tenant reminder"
      description={`Notify ${tenantName} using your Tenancy Settings templates.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SearchableSelect
          label="Reminder type"
          value={type}
          onChange={(value) => setType(value as ReminderType)}
          options={REMINDER_TYPE_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        />
        <SearchableSelect
          label="Channel"
          value={channel}
          onChange={(value) => setChannel(value as ReminderChannel)}
          options={CHANNEL_OPTIONS.filter(
            (option) => !smsBlocked || option.value === 'email',
          ).map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        />
        {smsBlocked ? (
          <p className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
            SMS needs a positive wallet balance. Top up under{' '}
            <Link
              href="/dashboard/bulk-sms?tab=wallet"
              className="font-semibold underline underline-offset-2"
            >
              Bulk SMS → Wallet
            </Link>
            . Email reminders still work now.
          </p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            SMS requires a positive wallet balance — top up under{' '}
            <Link
              href="/dashboard/bulk-sms?tab=wallet"
              className="font-medium text-brand-600 underline underline-offset-2"
            >
              Bulk SMS → Wallet
            </Link>
            . Email is sent as branded HTML with the tenant’s name.
          </p>
        )}
        {smsChannel && !smsBlocked ? (
          senderOptions.length ? (
            <SearchableSelect
              label="Sender ID"
              value={senderId}
              onChange={setSenderId}
              options={senderOptions}
            />
          ) : (
            <p className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
              No approved sender ID yet. Request one under{' '}
              <Link
                href="/dashboard/bulk-sms?tab=sender-ids"
                className="font-semibold underline underline-offset-2"
              >
                Bulk SMS → Sender IDs
              </Link>{' '}
              and refresh until it shows Approved.
            </p>
          )
        ) : null}
        {leaseOptions.length ? (
          <SearchableSelect
            label="Lease"
            value={leaseId}
            onChange={setLeaseId}
            options={leaseOptions}
          />
        ) : (
          <p className="text-sm text-slate-500">
            No leases found. Create a lease before sending reminders.
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={
              sendReminder.isPending ||
              !leaseOptions.length ||
              !leaseId ||
              (smsChannel && !smsBlocked && !senderId)
            }
          >
            {sendReminder.isPending ? 'Sending…' : 'Send reminder'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
