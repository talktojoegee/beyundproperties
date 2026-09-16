'use client';

import {
  BulkSmsPreviewDto,
  useBulkSmsPhoneGroups,
  useBulkSmsPreview,
  useBulkSmsSchedule,
  useBulkSmsSenderIds,
  useBulkSmsSend,
  useBulkSmsWallet,
  usePermissions,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ColorStatCard,
  Dialog,
  Input,
  Textarea,
  cn,
  formatCurrency,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { CalendarClock, Eye, MessageSquare, Send, Wallet } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SENDER_ID, SMS_WEEKDAYS, smsPages } from '../../lib/sms-utils';

type DeliveryMode = 'instant' | 'schedule';
type RecurrenceMode = 'once' | 'weekly';

function defaultScheduledAt(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 30);
  d.setSeconds(0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ComposeTab({ onGoWallet }: { onGoWallet: () => void }) {
  const { data: authorization } = usePermissions();
  const canSend = authorization?.permissions.includes('bulk-sms:send') ?? true;

  const [preview, setPreview] = useState<BulkSmsPreviewDto | null>(null);
  const [form, setForm] = useState({
    senderId: DEFAULT_SENDER_ID,
    phoneGroupIds: [] as string[],
    phoneNumbers: '',
    message: '',
    deliveryMode: 'instant' as DeliveryMode,
    scheduledAt: defaultScheduledAt(),
    recurrenceMode: 'once' as RecurrenceMode,
    recurrenceDays: [] as number[],
  });

  const walletQuery = useBulkSmsWallet();
  const groupsQuery = useBulkSmsPhoneGroups();
  const senderIdsQuery = useBulkSmsSenderIds();
  const previewMutation = useBulkSmsPreview();
  const sendMutation = useBulkSmsSend();
  const scheduleMutation = useBulkSmsSchedule();

  const resetForm = () => {
    setPreview(null);
    setForm({
      senderId: DEFAULT_SENDER_ID,
      phoneGroupIds: [],
      phoneNumbers: '',
      message: '',
      deliveryMode: 'instant',
      scheduledAt: defaultScheduledAt(),
      recurrenceMode: 'once',
      recurrenceDays: [],
    });
  };

  const toggleGroup = (id: string) => {
    setForm((f) => ({
      ...f,
      phoneGroupIds: f.phoneGroupIds.includes(id)
        ? f.phoneGroupIds.filter((g) => g !== id)
        : [...f.phoneGroupIds, id],
    }));
  };

  const toggleRecurrenceDay = (day: number) => {
    setForm((f) => ({
      ...f,
      recurrenceDays: f.recurrenceDays.includes(day)
        ? f.recurrenceDays.filter((d) => d !== day)
        : [...f.recurrenceDays, day],
    }));
  };

  const pages = smsPages(form.message);
  const approvedSenders = (senderIdsQuery.data ?? []).filter(
    (s) => s.status === 'APPROVED',
  );
  const groups = groupsQuery.data ?? [];

  const scheduleValid =
    form.deliveryMode === 'instant' ||
    (Boolean(form.scheduledAt) &&
      (form.recurrenceMode === 'once' || form.recurrenceDays.length > 0));

  async function handlePreview() {
    try {
      const data = await previewMutation.mutateAsync({
        message: form.message,
        senderId: form.senderId,
        phoneNumbers: form.phoneNumbers.trim() || undefined,
        phoneGroupIds: form.phoneGroupIds.length
          ? form.phoneGroupIds
          : undefined,
      });
      setPreview(data);
    } catch (error) {
      notifyTransactionError(
        'Preview failed',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function handleSend(data: BulkSmsPreviewDto) {
    try {
      await sendMutation.mutateAsync({
        message: data.message,
        senderId: data.senderId,
        retailPrice: data.retailPrice,
        pages: data.pages,
        persons: data.persons,
        phoneNumbersResolved: data.phoneNumbers,
      });
      notifyTransactionSuccess('Message sent');
      resetForm();
    } catch (error) {
      notifyTransactionError(
        'Send failed',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function handleSchedule(data: BulkSmsPreviewDto) {
    try {
      await scheduleMutation.mutateAsync({
        message: data.message,
        senderId: data.senderId,
        phoneGroupIds: form.phoneGroupIds.length
          ? form.phoneGroupIds
          : undefined,
        phoneNumbers: form.phoneNumbers.trim() || undefined,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        recurrence: form.recurrenceMode === 'weekly' ? 'WEEKLY' : 'ONCE',
        recurrenceDays:
          form.recurrenceMode === 'weekly' ? form.recurrenceDays : undefined,
      });
      notifyTransactionSuccess('SMS scheduled');
      resetForm();
    } catch (error) {
      notifyTransactionError(
        'Schedule failed',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <div className="space-y-4">
      <Card className="border-brand-100 bg-gradient-to-br from-brand-50 to-white dark:from-brand-950/30 dark:to-slate-900">
        <CardBody className="flex items-center gap-4 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              SMS Wallet Balance
            </p>
            <p className="text-xl font-bold text-brand-700 dark:text-brand-300">
              {formatCurrency(walletQuery.data?.balance ?? 0)}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={onGoWallet}>
            Top Up
          </Button>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Compose Message"
          description="Send instantly or schedule one-time / recurring SMS"
        />
        <CardBody className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              Delivery
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, deliveryMode: 'instant' })}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition',
                  form.deliveryMode === 'instant'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900',
                )}
              >
                <Send className="h-4 w-4" /> Send instantly
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, deliveryMode: 'schedule' })}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition',
                  form.deliveryMode === 'schedule'
                    ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900',
                )}
              >
                <CalendarClock className="h-4 w-4" /> Schedule
              </button>
            </div>
          </div>

          {form.deliveryMode === 'schedule' && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <Input
                label="Date & time"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) =>
                  setForm({ ...form, scheduledAt: e.target.value })
                }
                required
              />
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Repeat
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        recurrenceMode: 'once',
                        recurrenceDays: [],
                      })
                    }
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-sm transition',
                      form.recurrenceMode === 'once'
                        ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700',
                    )}
                  >
                    Once
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, recurrenceMode: 'weekly' })
                    }
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-sm transition',
                      form.recurrenceMode === 'weekly'
                        ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700',
                    )}
                  >
                    Recurring weekly
                  </button>
                </div>
              </div>
              {form.recurrenceMode === 'weekly' && (
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                    On these days
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SMS_WEEKDAYS.map((day) => (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleRecurrenceDay(day.value)}
                        className={cn(
                          'rounded-lg border px-3 py-1.5 text-sm transition',
                          form.recurrenceDays.includes(day.value)
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700',
                        )}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Sender ID
              </label>
              <select
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-900"
                value={form.senderId}
                onChange={(e) => setForm({ ...form, senderId: e.target.value })}
              >
                <option value={DEFAULT_SENDER_ID}>
                  {DEFAULT_SENDER_ID} (Default)
                </option>
                {approvedSenders.map((s) => (
                  <option key={s.id} value={s.senderId}>
                    {s.senderId}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                Phone Groups
              </p>
              <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2 dark:border-slate-700">
                {groups.length === 0 ? (
                  <p className="px-1 py-2 text-xs text-slate-500">
                    No phone groups yet
                  </p>
                ) : (
                  groups.map((g) => (
                    <label
                      key={g.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <input
                        type="checkbox"
                        checked={form.phoneGroupIds.includes(g.id)}
                        onChange={() => toggleGroup(g.id)}
                        className="rounded border-slate-300"
                      />
                      <span>
                        {g.name}{' '}
                        <span className="text-slate-400">
                          ({g.contactCount})
                        </span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <Textarea
            label="Phone Numbers"
            value={form.phoneNumbers}
            onChange={(e) => setForm({ ...form, phoneNumbers: e.target.value })}
            rows={3}
            placeholder="08012345678, 08098765432"
          />

          <div>
            <Textarea
              label="Message"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              rows={5}
              placeholder="Compose your message..."
              required
            />
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-slate-500">1 page = 160 characters</span>
              <span className="font-medium text-rose-600">
                {form.message.length} chars | {pages} page(s)
              </span>
            </div>
          </div>

          {canSend && (
            <Button
              onClick={() => void handlePreview()}
              loading={previewMutation.isPending}
              disabled={!form.message.trim() || !scheduleValid}
            >
              <Eye className="h-4 w-4" /> Preview Message
            </Button>
          )}
        </CardBody>
      </Card>

      <Dialog
        open={!!preview}
        onClose={() => setPreview(null)}
        title="Review SMS"
        size="xl"
      >
        {preview && (
          <div className="space-y-4 overflow-y-auto p-1">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <ColorStatCard
                label="Recipients"
                value={preview.persons}
                icon={<MessageSquare className="h-5 w-5" />}
                color="blue"
                dense
              />
              <ColorStatCard
                label="Pages"
                value={preview.pages}
                icon={<MessageSquare className="h-5 w-5" />}
                color="emerald"
                dense
              />
              <ColorStatCard
                label="Total Cost"
                value={formatCurrency(preview.retailPrice)}
                icon={<Wallet className="h-5 w-5" />}
                color="amber"
                dense
              />
              <ColorStatCard
                label="Wallet Balance"
                value={formatCurrency(preview.walletBalance)}
                icon={<Wallet className="h-5 w-5" />}
                color={preview.hasEnoughBalance ? 'emerald' : 'rose'}
                dense
              />
            </div>

            {form.deliveryMode === 'schedule' && (
              <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100">
                <p className="font-medium">
                  {form.recurrenceMode === 'weekly'
                    ? `Recurring every ${form.recurrenceDays
                        .slice()
                        .sort((a, b) => a - b)
                        .map(
                          (d) => SMS_WEEKDAYS.find((w) => w.value === d)?.short,
                        )
                        .join(', ')}`
                    : 'One-time schedule'}
                </p>
                <p className="mt-1">
                  First run:{' '}
                  {new Date(form.scheduledAt).toLocaleString('en-NG')}
                </p>
              </div>
            )}

            {Object.keys(preview.networkSummary).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(preview.networkSummary).map(
                  ([network, count]) => (
                    <Badge key={network} tone="gray">
                      {network}: {count}
                    </Badge>
                  ),
                )}
              </div>
            )}

            {!preview.hasEnoughBalance && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                Insufficient balance. You need an additional{' '}
                {formatCurrency(preview.shortfall)} to{' '}
                {form.deliveryMode === 'instant' ? 'send' : 'schedule'} this
                message.
              </div>
            )}

            <Input
              label="Sender ID"
              value={preview.senderId}
              readOnly
              disabled
            />
            <Textarea
              label="Phone Numbers"
              value={preview.phoneNumbers}
              readOnly
              disabled
              rows={3}
            />
            <Textarea
              label="Message"
              value={preview.message}
              readOnly
              disabled
              rows={4}
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPreview(null)}>
                Back
              </Button>
              {preview.hasEnoughBalance ? (
                form.deliveryMode === 'instant' ? (
                  <Button
                    loading={sendMutation.isPending}
                    onClick={() => void handleSend(preview)}
                  >
                    Send Message
                  </Button>
                ) : (
                  <Button
                    loading={scheduleMutation.isPending}
                    onClick={() => void handleSchedule(preview)}
                  >
                    <CalendarClock className="h-4 w-4" /> Schedule Message
                  </Button>
                )
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setPreview(null);
                    onGoWallet();
                  }}
                >
                  Top Up Wallet
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
