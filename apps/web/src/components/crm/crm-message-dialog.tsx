'use client';

import { ADDON_SLUGS } from '@saas/constants';
import {
  useAddonAccess,
  useBulkSmsSenderIds,
  useSendCrmMessage,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Dialog,
  Input,
  Label,
  SearchableSelect,
  Textarea,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { smsPages } from '../../lib/sms-utils';

export function CrmMessageDialog({
  open,
  channel,
  recipientName,
  email,
  phone,
  contactId,
  leadId,
  onClose,
}: {
  open: boolean;
  channel: 'email' | 'sms';
  recipientName: string;
  email?: string | null;
  phone?: string | null;
  contactId?: string;
  leadId?: string;
  onClose: () => void;
}) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [senderId, setSenderId] = useState('');

  const sendMessage = useSendCrmMessage();
  const { hasAccess: hasBulkSms, isLoading: bulkSmsLoading } = useAddonAccess(
    ADDON_SLUGS.BULK_SMS,
  );
  const smsBlocked = channel === 'sms' && !bulkSmsLoading && !hasBulkSms;
  const senderIdsQuery = useBulkSmsSenderIds(
    open && channel === 'sms' && hasBulkSms && !smsBlocked,
  );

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

  useEffect(() => {
    if (!open) return;
    setSubject('');
    setBody('');
    setSenderId('');
  }, [open, channel]);

  useEffect(() => {
    if (channel !== 'sms' || !approvedSenders.length) return;
    if (senderId && approvedSenders.some((row) => row.senderId === senderId)) {
      return;
    }
    setSenderId(approvedSenders[0]?.senderId ?? '');
  }, [channel, approvedSenders, senderId]);

  const destination = channel === 'email' ? email?.trim() : phone?.trim();
  const missingDestination =
    channel === 'email'
      ? 'This contact has no email address on file.'
      : 'This contact has no phone number on file.';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!destination) {
      notifyTransactionError('Missing details', missingDestination);
      return;
    }

    if (channel === 'email' && !subject.trim()) {
      notifyTransactionError('Subject required', 'Enter an email subject.');
      return;
    }

    if (!body.trim()) {
      notifyTransactionError('Message required', 'Enter a message to send.');
      return;
    }

    if (smsBlocked) {
      notifyTransactionError(
        'Bulk SMS required',
        'Install the free Bulk SMS addon and top up your SMS wallet before sending SMS.',
      );
      return;
    }

    if (channel === 'sms' && !senderId) {
      notifyTransactionError(
        'Sender ID required',
        'Approve a sender ID under Bulk SMS → Sender IDs, then choose it here.',
      );
      return;
    }

    try {
      await sendMessage.mutateAsync({
        contactId,
        leadId,
        channel,
        subject:
          channel === 'email' ? subject.trim() : subject.trim() || undefined,
        body: body.trim(),
        senderId: channel === 'sms' ? senderId : undefined,
      });
      notifyTransactionSuccess(
        channel === 'email' ? 'Email sent' : 'SMS sent',
        `Message to ${recipientName} was sent and added to the conversation log.`,
      );
      onClose();
    } catch (error) {
      notifyTransactionError(
        channel === 'email' ? 'Could not send email' : 'Could not send SMS',
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : undefined,
      );
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={channel === 'email' ? 'Send email' : 'Send SMS'}
      description={`Message ${recipientName} and keep a copy on the conversation log.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>{channel === 'email' ? 'To' : 'Phone'}</Label>
          <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
            {destination || 'Not on file'}
          </p>
        </div>

        {channel === 'email' ? (
          <div>
            <Label htmlFor="crm-message-subject">Subject</Label>
            <Input
              id="crm-message-subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Follow-up"
              required
            />
          </div>
        ) : null}

        <div>
          <Label htmlFor="crm-message-body">Message</Label>
          <Textarea
            id="crm-message-body"
            rows={channel === 'sms' ? 5 : 8}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={
              channel === 'email' ? 'Write the email…' : 'Write the SMS…'
            }
            required
          />
          {channel === 'sms' ? (
            <p className="mt-1 text-xs text-slate-500">
              {body.length} chars · {smsPages(body)} page
              {smsPages(body) === 1 ? '' : 's'}
            </p>
          ) : null}
        </div>

        {channel === 'sms' ? (
          smsBlocked ? (
            <p className="rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
              SMS needs the Bulk SMS addon and a wallet top-up.{' '}
              <Link
                href="/dashboard/marketplace"
                className="font-semibold underline underline-offset-2"
              >
                Install from Marketplace
              </Link>{' '}
              then top up under{' '}
              <Link
                href="/dashboard/bulk-sms?tab=wallet"
                className="font-semibold underline underline-offset-2"
              >
                Bulk SMS → Wallet
              </Link>
              .
            </p>
          ) : senderOptions.length ? (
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

        <div className="flex justify-end gap-2 border-t border-slate-200/80 pt-4 dark:border-slate-700/80">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={sendMessage.isPending}
            disabled={
              sendMessage.isPending ||
              !destination ||
              (channel === 'sms' && (smsBlocked || !senderId))
            }
          >
            {channel === 'email' ? 'Send email' : 'Send SMS'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
