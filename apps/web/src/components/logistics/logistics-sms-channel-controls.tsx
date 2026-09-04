'use client';

import { ADDON_SLUGS } from '@saas/constants';
import {
  useAddonAccess,
  useBulkSmsSenderIds,
  useBulkSmsWallet,
} from '@saas/hooks';
import { Select } from '@saas/ui';
import Link from 'next/link';
import { useEffect, useMemo } from 'react';

const money = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

export function useLogisticsSmsChannel(channel: 'email' | 'sms' | 'both') {
  const smsChannel = channel === 'sms' || channel === 'both';
  const { hasAccess: hasBulkSms, isLoading: bulkSmsLoading } = useAddonAccess(
    ADDON_SLUGS.BULK_SMS,
  );
  const smsBlocked = !bulkSmsLoading && !hasBulkSms;
  const senderIdsQuery = useBulkSmsSenderIds(hasBulkSms && !smsBlocked);
  const walletQuery = useBulkSmsWallet(hasBulkSms && !smsBlocked);

  const approvedSenders = useMemo(
    () =>
      (senderIdsQuery.data ?? []).filter(
        (row) => String(row.status).toUpperCase() === 'APPROVED',
      ),
    [senderIdsQuery.data],
  );

  const walletBalance = walletQuery.data?.balance ?? 0;
  const hasBalance = walletBalance > 0;
  const canSendSms =
    smsChannel && !smsBlocked && approvedSenders.length > 0 && hasBalance;

  return {
    smsChannel,
    smsBlocked,
    bulkSmsLoading,
    approvedSenders,
    walletBalance,
    hasBalance,
    canSendSms,
    walletLoading: walletQuery.isLoading,
    sendersLoading: senderIdsQuery.isLoading,
  };
}

export function LogisticsSmsChannelControls({
  channel,
  senderId,
  onSenderIdChange,
  onChannelFallbackToEmail,
}: {
  channel: 'email' | 'sms' | 'both';
  senderId: string;
  onSenderIdChange: (value: string) => void;
  onChannelFallbackToEmail?: () => void;
}) {
  const {
    smsChannel,
    smsBlocked,
    approvedSenders,
    walletBalance,
    hasBalance,
    canSendSms,
  } = useLogisticsSmsChannel(channel);

  useEffect(() => {
    if (smsBlocked && smsChannel) {
      onChannelFallbackToEmail?.();
    }
  }, [smsBlocked, smsChannel, onChannelFallbackToEmail]);

  useEffect(() => {
    if (!smsChannel || !approvedSenders.length) return;
    if (senderId && approvedSenders.some((row) => row.senderId === senderId)) {
      return;
    }
    onSenderIdChange(approvedSenders[0]?.senderId ?? '');
  }, [smsChannel, approvedSenders, senderId, onSenderIdChange]);

  if (!smsChannel) {
    return (
      <p className="text-xs text-slate-500">
        Email is sent as a styled HTML message.
      </p>
    );
  }

  if (smsBlocked) {
    return (
      <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
        SMS requires an active{' '}
        <Link
          href="/dashboard/marketplace"
          className="font-semibold underline underline-offset-2"
        >
          Bulk SMS addon
        </Link>
        . Install it, approve a sender ID, and top up the wallet before sending
        SMS. Email still works.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
        <p>
          SMS wallet:{' '}
          <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {money.format(walletBalance)}
          </span>
          {!hasBalance ? (
            <>
              {' '}
              — top up under{' '}
              <Link
                href="/dashboard/bulk-sms?tab=wallet"
                className="font-semibold text-brand-600 underline underline-offset-2"
              >
                Bulk SMS → Wallet
              </Link>
            </>
          ) : (
            <> · charged per SMS page from this balance</>
          )}
        </p>
      </div>

      {!hasBalance ? (
        <p className="rounded-xl border border-rose-200/80 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100">
          Insufficient SMS wallet balance. Top up before sending SMS.
        </p>
      ) : null}

      {approvedSenders.length ? (
        <Select
          label="Sender ID"
          value={senderId}
          onChange={(e) => onSenderIdChange(e.target.value)}
          disabled={!hasBalance}
        >
          {approvedSenders.map((row) => (
            <option key={row.id} value={row.senderId}>
              {row.senderId}
            </option>
          ))}
        </Select>
      ) : (
        <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
          No approved sender ID yet. Request one under{' '}
          <Link
            href="/dashboard/bulk-sms?tab=sender-ids"
            className="font-semibold underline underline-offset-2"
          >
            Bulk SMS → Sender IDs
          </Link>{' '}
          and wait until status is Approved.
        </p>
      )}

      {canSendSms && senderId ? (
        <p className="text-xs text-slate-500">
          SMS is plain text from sender <strong>{senderId}</strong>. Email (if
          selected) is styled HTML.
        </p>
      ) : null}
    </div>
  );
}
