'use client';

import { getLogisticsStatusLabel } from '@saas/constants';
import {
  useLogisticsContactProfile,
  useNotifyLogisticsContact,
  useUpdateLogisticsContact,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select, Textarea } from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { LogisticsShell } from './logistics-shell';
import {
  LogisticsSmsChannelControls,
  useLogisticsSmsChannel,
} from './logistics-sms-channel-controls';

const money = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function formatMoney(value: number) {
  return money.format(value);
}

type StatTone =
  | 'brand'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'orange'
  | 'indigo';

const STAT_TONES: Record<
  StatTone,
  { card: string; label: string; value: string; accent: string }
> = {
  brand: {
    card: 'border-brand-200/80 bg-gradient-to-br from-brand-50 to-white dark:border-brand-900 dark:from-brand-950/50 dark:to-slate-950',
    label: 'text-brand-700 dark:text-brand-300',
    value: 'text-brand-900 dark:text-brand-100',
    accent: 'bg-brand-500',
  },
  sky: {
    card: 'border-sky-200/80 bg-gradient-to-br from-sky-50 to-white dark:border-sky-900 dark:from-sky-950/40 dark:to-slate-950',
    label: 'text-sky-700 dark:text-sky-300',
    value: 'text-sky-950 dark:text-sky-100',
    accent: 'bg-sky-500',
  },
  emerald: {
    card: 'border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white dark:border-emerald-900 dark:from-emerald-950/40 dark:to-slate-950',
    label: 'text-emerald-700 dark:text-emerald-300',
    value: 'text-emerald-950 dark:text-emerald-100',
    accent: 'bg-emerald-500',
  },
  amber: {
    card: 'border-amber-200/80 bg-gradient-to-br from-amber-50 to-white dark:border-amber-900 dark:from-amber-950/40 dark:to-slate-950',
    label: 'text-amber-800 dark:text-amber-300',
    value: 'text-amber-950 dark:text-amber-100',
    accent: 'bg-amber-500',
  },
  rose: {
    card: 'border-rose-200/80 bg-gradient-to-br from-rose-50 to-white dark:border-rose-900 dark:from-rose-950/40 dark:to-slate-950',
    label: 'text-rose-700 dark:text-rose-300',
    value: 'text-rose-950 dark:text-rose-100',
    accent: 'bg-rose-500',
  },
  teal: {
    card: 'border-teal-200/80 bg-gradient-to-br from-teal-50 to-white dark:border-teal-900 dark:from-teal-950/40 dark:to-slate-950',
    label: 'text-teal-700 dark:text-teal-300',
    value: 'text-teal-950 dark:text-teal-100',
    accent: 'bg-teal-500',
  },
  orange: {
    card: 'border-orange-200/80 bg-gradient-to-br from-orange-50 to-white dark:border-orange-900 dark:from-orange-950/40 dark:to-slate-950',
    label: 'text-orange-800 dark:text-orange-300',
    value: 'text-orange-950 dark:text-orange-100',
    accent: 'bg-orange-500',
  },
  indigo: {
    card: 'border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-white dark:border-indigo-900 dark:from-indigo-950/40 dark:to-slate-950',
    label: 'text-indigo-700 dark:text-indigo-300',
    value: 'text-indigo-950 dark:text-indigo-100',
    accent: 'bg-indigo-500',
  },
};

function StatCard({
  label,
  value,
  tone,
  compact,
}: {
  label: string;
  value: string;
  tone: StatTone;
  compact?: boolean;
}) {
  const styles = STAT_TONES[tone];
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border px-3 shadow-sm ${styles.card} ${
        compact ? 'py-2.5' : 'py-3.5'
      }`}
    >
      <span
        className={`absolute inset-y-0 left-0 w-1 ${styles.accent}`}
        aria-hidden
      />
      <p
        className={`pl-2 text-[11px] font-semibold uppercase tracking-wide ${styles.label}`}
      >
        {label}
      </p>
      <p
        className={`mt-1 pl-2 font-semibold tabular-nums ${styles.value} ${
          compact ? 'text-base' : 'text-xl'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

const ROLE_OPTIONS = [
  { value: 'both', label: 'Sender & recipient' },
  { value: 'sender', label: 'Sender' },
  { value: 'recipient', label: 'Recipient' },
] as const;

type ContactRole = (typeof ROLE_OPTIONS)[number]['value'];

const ROLE_LABELS: Record<string, string> = {
  both: 'Sender & recipient',
  sender: 'Sender',
  recipient: 'Recipient',
};

const PARTY_ROLE_BADGE: Record<string, string> = {
  sender: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  recipient:
    'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
  both: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function LogisticsContactDetailPanel({ id }: { id: string }) {
  const [partyRole, setPartyRole] = useState<'all' | 'sender' | 'recipient'>(
    'all',
  );
  const [page, setPage] = useState(1);
  const { data, isLoading, refetch } = useLogisticsContactProfile(id, {
    page,
    limit: 20,
    partyRole,
  });
  const updateContact = useUpdateLogisticsContact();
  const notifyContact = useNotifyLogisticsContact();

  const [editing, setEditing] = useState(false);
  const [role, setRole] = useState<ContactRole>('both');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [notes, setNotes] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  const [notifyChannel, setNotifyChannel] = useState<'email' | 'sms' | 'both'>(
    'email',
  );
  const [notifySubject, setNotifySubject] = useState('');
  const [notifyMessage, setNotifyMessage] = useState('');
  const [notifySenderId, setNotifySenderId] = useState('');
  const [notifyHint, setNotifyHint] = useState<string | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);

  const smsGate = useLogisticsSmsChannel(notifyChannel);
  const fallbackToEmail = useCallback(() => setNotifyChannel('email'), []);

  const contact = data?.contact;
  const summary = data?.summary;
  const shipmentMeta = data?.shipments.meta;

  useEffect(() => {
    if (!contact) return;
    setRole((contact.role as ContactRole) || 'both');
    setName(contact.name);
    setPhone(contact.phone);
    setEmail(contact.email ?? '');
    setAddressLine1(contact.addressLine1);
    setLandmark(contact.landmark ?? '');
    setCity(contact.city ?? '');
    setState(contact.state ?? '');
    setLga(contact.lga ?? '');
    setNotes(contact.notes ?? '');
  }, [contact]);

  useEffect(() => {
    setPage(1);
  }, [partyRole]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    setSaveError(null);
    try {
      await updateContact.mutateAsync({
        id,
        input: {
          role,
          name,
          phone,
          email: email || undefined,
          addressLine1,
          landmark: landmark || undefined,
          city: city || undefined,
          state: state || undefined,
          lga: lga || undefined,
          notes: notes || undefined,
        },
      });
      setEditing(false);
      void refetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save');
    }
  }

  async function onNotify(event: FormEvent) {
    event.preventDefault();
    setNotifyError(null);
    setNotifyHint(null);
    try {
      if (smsGate.smsChannel && (!smsGate.canSendSms || !notifySenderId)) {
        throw new Error(
          'SMS needs Bulk SMS addon, approved sender ID, and wallet balance.',
        );
      }
      const result = await notifyContact.mutateAsync({
        id,
        input: {
          channel: notifyChannel,
          message: notifyMessage,
          subject: notifySubject || undefined,
          senderId: smsGate.smsChannel ? notifySenderId : undefined,
        },
      });
      const parts = [
        result.emailSent ? 'Email sent' : null,
        result.smsSent ? 'SMS sent' : null,
        result.skippedReason ?? null,
      ].filter(Boolean);
      setNotifyHint(parts.join(' · '));
      setNotifyMessage('');
    } catch (err) {
      setNotifyError(
        err instanceof Error ? err.message : 'Failed to send message',
      );
    }
  }

  if (isLoading || !contact || !summary) {
    return (
      <LogisticsShell
        title="Contact"
        description="Loading contact profile and shipment history…"
      >
        <p className="text-sm text-slate-500">Loading…</p>
      </LogisticsShell>
    );
  }

  const location = [contact.city, contact.state, contact.lga]
    .filter(Boolean)
    .join(', ');

  return (
    <LogisticsShell
      title={contact.name}
      description="Profile, messaging, and shipment history for this address-book contact."
      action={
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? 'Cancel edit' : 'Edit contact'}
          </Button>
          <Link
            href="/dashboard/logistics/shipments/new"
            className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            New shipment
          </Link>
          <Link
            href="/dashboard/logistics/address-book"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Back
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        {editing ? (
          <Card>
            <CardBody>
              <form
                className="grid gap-3 sm:grid-cols-2"
                onSubmit={(e) => void onSave(e)}
              >
                <Select
                  label="Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as ContactRole)}
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
                <Input
                  required
                  label="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Input
                  required
                  label="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Input
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  required
                  label="Address"
                  className="sm:col-span-2"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                />
                <Input
                  label="Landmark"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                />
                <Input
                  label="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                <Input
                  label="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
                <Input
                  label="LGA"
                  value={lga}
                  onChange={(e) => setLga(e.target.value)}
                />
                <Input
                  label="Notes"
                  className="sm:col-span-2"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                {saveError ? (
                  <p className="sm:col-span-2 text-sm text-red-600">
                    {saveError}
                  </p>
                ) : null}
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={updateContact.isPending}>
                    {updateContact.isPending ? 'Saving…' : 'Save contact'}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-brand-50/40 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold text-white shadow-sm">
                {initials(contact.name) || '?'}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {contact.name}
                  </h2>
                  <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                    {ROLE_LABELS[contact.role] ?? contact.role}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {contact.phone}
                  {contact.email ? ` · ${contact.email}` : ''}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {contact.addressLine1}
                  {contact.landmark ? ` · ${contact.landmark}` : ''}
                  {location ? ` · ${location}` : ''}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Active{' '}
                  {summary.firstShipmentAt
                    ? new Date(summary.firstShipmentAt).toLocaleDateString()
                    : '—'}{' '}
                  →{' '}
                  {summary.lastShipmentAt
                    ? new Date(summary.lastShipmentAt).toLocaleDateString()
                    : '—'}
                </p>
              </div>
            </div>
            <div className="grid w-full max-w-xl grid-cols-3 gap-2.5 sm:grid-cols-3">
              <StatCard
                compact
                tone="sky"
                label="Shipments"
                value={String(summary.totalShipments)}
              />
              <StatCard
                compact
                tone="emerald"
                label="Delivered"
                value={String(summary.delivered)}
              />
              <StatCard
                compact
                tone="brand"
                label="Fees"
                value={formatMoney(summary.totalDeliveryFees)}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardBody>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Activity breakdown
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                  tone="sky"
                  label="As sender"
                  value={String(summary.asSender)}
                />
                <StatCard
                  tone="indigo"
                  label="As recipient"
                  value={String(summary.asRecipient)}
                />
                <StatCard
                  tone="amber"
                  label="In progress"
                  value={String(summary.inTransit)}
                />
                <StatCard
                  tone="rose"
                  label="Failed / returned"
                  value={String(summary.failedOrReturned)}
                />
                <StatCard
                  tone="orange"
                  label="COD volume"
                  value={formatMoney(summary.totalCodAmount)}
                />
                <StatCard
                  tone="teal"
                  label="Declared value"
                  value={formatMoney(summary.totalDeclaredValue)}
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Message contact
              </h3>
              <form
                className="mt-3 space-y-3"
                onSubmit={(e) => void onNotify(e)}
              >
                <Select
                  label="Channel"
                  value={notifyChannel}
                  onChange={(e) =>
                    setNotifyChannel(e.target.value as 'email' | 'sms' | 'both')
                  }
                >
                  <option value="email">Email</option>
                  {!smsGate.smsBlocked ? (
                    <>
                      <option value="sms">SMS</option>
                      <option value="both">Email & SMS</option>
                    </>
                  ) : null}
                </Select>
                <LogisticsSmsChannelControls
                  channel={notifyChannel}
                  senderId={notifySenderId}
                  onSenderIdChange={setNotifySenderId}
                  onChannelFallbackToEmail={fallbackToEmail}
                />
                {(notifyChannel === 'email' || notifyChannel === 'both') && (
                  <Input
                    label="Subject (optional)"
                    value={notifySubject}
                    onChange={(e) => setNotifySubject(e.target.value)}
                  />
                )}
                <Textarea
                  required
                  label="Message"
                  rows={4}
                  value={notifyMessage}
                  onChange={(e) => setNotifyMessage(e.target.value)}
                  placeholder="Write your update or reminder…"
                />
                {notifyHint ? (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    {notifyHint}
                  </p>
                ) : null}
                {notifyError ? (
                  <p className="text-xs text-red-600">{notifyError}</p>
                ) : null}
                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    notifyContact.isPending ||
                    !notifyMessage.trim() ||
                    (smsGate.smsChannel &&
                      (!smsGate.canSendSms || !notifySenderId))
                  }
                >
                  {notifyContact.isPending ? 'Sending…' : 'Send message'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Transaction log
              </h2>
              <p className="text-xs text-slate-500">
                {shipmentMeta?.total ?? 0} shipment
                {(shipmentMeta?.total ?? 0) === 1 ? '' : 's'} matched by phone
              </p>
            </div>
            <Select
              label="Show"
              value={partyRole}
              onChange={(e) =>
                setPartyRole(e.target.value as 'all' | 'sender' | 'recipient')
              }
              className="max-w-[11rem]"
            >
              <option value="all">All roles</option>
              <option value="sender">As sender</option>
              <option value="recipient">As recipient</option>
            </Select>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Tracking</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Counterpart</th>
                  <th className="px-4 py-2.5">Route</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Fee</th>
                  <th className="px-4 py-2.5">COD</th>
                  <th className="px-4 py-2.5">Created</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {(data.shipments.data ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No shipments found for this contact yet.
                    </td>
                  </tr>
                ) : (
                  data.shipments.data.map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {(page - 1) * 20 + index + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.trackingNumber}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${PARTY_ROLE_BADGE[row.partyRole] ?? ''}`}
                        >
                          {row.partyRole === 'both'
                            ? 'Both'
                            : row.partyRole === 'sender'
                              ? 'Sender'
                              : 'Recipient'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{row.counterpartName}</p>
                        <p className="text-xs text-slate-500">
                          {row.counterpartPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {row.origin || '—'}
                        {' → '}
                        {row.destination || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {getLogisticsStatusLabel(row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.deliveryFee)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.codAmount > 0 ? formatMoney(row.codAmount) : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        <p>{new Date(row.createdAt).toLocaleDateString()}</p>
                        {row.actualDeliveryAt ? (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400">
                            Delivered{' '}
                            {new Date(
                              row.actualDeliveryAt,
                            ).toLocaleDateString()}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/dashboard/logistics/shipments/${row.id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {shipmentMeta && shipmentMeta.total > 0 ? (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500">
                Page {shipmentMeta.page} of {shipmentMeta.totalPages} ·{' '}
                {shipmentMeta.total} total
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= shipmentMeta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      </div>
    </LogisticsShell>
  );
}
