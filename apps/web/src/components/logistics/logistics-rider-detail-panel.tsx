'use client';

import {
  getLogisticsStatusLabel,
  LOGISTICS_COD_STATUS_LABELS,
  LOGISTICS_COMMISSION_STATUS_LABELS,
  LOGISTICS_RIDER_STATUS_LABELS,
  LOGISTICS_RIDER_STATUSES,
  LOGISTICS_VEHICLE_TYPE_LABELS,
  type LogisticsCodStatus,
  type LogisticsCommissionStatus,
  type LogisticsRiderStatus,
} from '@saas/constants';
import {
  useLogisticsCodShipments,
  useLogisticsCommissions,
  useLogisticsRider,
  useLogisticsShipments,
  useUpdateLogisticsRider,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select } from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

const money = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function formatMoney(value: number) {
  return money.format(value);
}

export function LogisticsRiderDetailPanel({ id }: { id: string }) {
  const { data: rider, isLoading } = useLogisticsRider(id);
  const updateRider = useUpdateLogisticsRider();
  const { data: assignments } = useLogisticsShipments({
    page: 1,
    limit: 25,
    riderId: id,
  });
  const { data: commissions } = useLogisticsCommissions({
    page: 1,
    limit: 25,
    riderId: id,
  });
  const { data: codShipments } = useLogisticsCodShipments({
    page: 1,
    limit: 25,
    riderId: id,
  });
  const [statusError, setStatusError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [vehicleRegistration, setVehicleRegistration] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!rider) return;
    setFirstName(rider.firstName);
    setLastName(rider.lastName);
    setPhone(rider.phone);
    setEmail(rider.email ?? '');
    setAddress(rider.address ?? '');
    setVehicleRegistration(rider.vehicleRegistration ?? '');
    setBankName(rider.bankName ?? '');
    setBankAccountName(rider.bankAccountName ?? '');
    setBankAccountNumber(rider.bankAccountNumber ?? '');
    setNotes(rider.notes ?? '');
  }, [rider]);

  const commissionRows = commissions?.data ?? [];
  const commissionEarned = commissionRows.reduce(
    (sum, row) => sum + (row.status === 'void' ? 0 : row.amount),
    0,
  );
  const commissionPaid = commissionRows
    .filter((row) => row.status === 'paid')
    .reduce((sum, row) => sum + row.amount, 0);
  const commissionOutstanding = commissionRows
    .filter((row) => row.status === 'pending' || row.status === 'approved')
    .reduce((sum, row) => sum + row.amount, 0);

  const codRows = codShipments?.data ?? [];
  const codHeld = codRows
    .filter((row) =>
      ['collected', 'partially_collected'].includes(row.codStatus),
    )
    .reduce((sum, row) => sum + row.codCollectedAmount, 0);

  async function onStatusChange(next: LogisticsRiderStatus) {
    setStatusError(null);
    try {
      await updateRider.mutateAsync({ id, input: { status: next } });
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to update status',
      );
    }
  }

  async function onSaveProfile(event: FormEvent) {
    event.preventDefault();
    setSaveError(null);
    try {
      await updateRider.mutateAsync({
        id,
        input: {
          firstName,
          lastName,
          phone,
          email: email || undefined,
          address: address || undefined,
          vehicleRegistration: vehicleRegistration || undefined,
          bankName: bankName || undefined,
          bankAccountName: bankAccountName || undefined,
          bankAccountNumber: bankAccountNumber || undefined,
          notes: notes || undefined,
        },
      });
      setEditing(false);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save profile',
      );
    }
  }

  if (isLoading || !rider) {
    return (
      <LogisticsShell title="Rider" description="Loading rider profile…">
        <p className="text-sm text-slate-500">Loading…</p>
      </LogisticsShell>
    );
  }

  return (
    <LogisticsShell
      title={rider.fullName}
      description={[
        rider.riderCode ? `Code ${rider.riderCode}` : null,
        rider.phone,
        LOGISTICS_VEHICLE_TYPE_LABELS[
          rider.vehicleType as keyof typeof LOGISTICS_VEHICLE_TYPE_LABELS
        ] ?? rider.vehicleType,
      ]
        .filter(Boolean)
        .join(' · ')}
      action={
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? 'Cancel edit' : 'Edit profile'}
          </Button>
          <Link
            href="/dashboard/logistics/riders"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Back to riders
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
                onSubmit={(e) => void onSaveProfile(e)}
              >
                <Input
                  required
                  label="First name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  required
                  label="Last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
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
                  label="Address"
                  className="sm:col-span-2"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
                <Input
                  label="Vehicle registration"
                  value={vehicleRegistration}
                  onChange={(e) => setVehicleRegistration(e.target.value)}
                />
                <Input
                  label="Bank name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                />
                <Input
                  label="Account name"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                />
                <Input
                  label="Account number"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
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
                  <Button type="submit" disabled={updateRider.isPending}>
                    {updateRider.isPending ? 'Saving…' : 'Save profile'}
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <Card>
          <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Duty status
              </p>
              <Select
                className="mt-1"
                value={rider.status}
                disabled={updateRider.isPending}
                onChange={(e) =>
                  void onStatusChange(e.target.value as LogisticsRiderStatus)
                }
              >
                {LOGISTICS_RIDER_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {LOGISTICS_RIDER_STATUS_LABELS[item]}
                  </option>
                ))}
              </Select>
              {statusError ? (
                <p className="mt-1 text-xs text-red-600">{statusError}</p>
              ) : null}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Commission earned
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {formatMoney(commissionEarned)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Unpaid commission
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {formatMoney(commissionOutstanding)}
              </p>
              <p className="text-xs text-slate-500">
                Paid to date {formatMoney(commissionPaid)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                COD held (not remitted)
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {formatMoney(codHeld)}
              </p>
              <p className="text-xs text-slate-500">
                Status:{' '}
                {LOGISTICS_RIDER_STATUS_LABELS[
                  rider.status as LogisticsRiderStatus
                ] ?? rider.status}
              </p>
            </div>
          </CardBody>
          <div className="grid gap-2 border-t border-slate-200 px-5 py-3 text-sm dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-3">
            <p>
              <span className="text-slate-500">Bank:</span>{' '}
              {rider.bankName || '—'} {rider.bankAccountNumber || ''}
            </p>
            <p>
              <span className="text-slate-500">Account name:</span>{' '}
              {rider.bankAccountName || '—'}
            </p>
            <p>
              <span className="text-slate-500">Vehicle reg:</span>{' '}
              {rider.vehicleRegistration || '—'}
            </p>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Assignment log
            </h2>
            <p className="text-xs text-slate-500">
              Shipments currently or previously assigned to this rider
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Tracking</th>
                  <th className="px-4 py-2.5">Recipient</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Attempts</th>
                  <th className="px-4 py-2.5">Fee</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {(assignments?.data ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-slate-500">
                      No assignments yet.
                    </td>
                  </tr>
                ) : (
                  (assignments?.data ?? []).map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.trackingNumber}
                      </td>
                      <td className="px-4 py-3">{row.recipient.name}</td>
                      <td className="px-4 py-3">
                        {getLogisticsStatusLabel(row.status)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {row.deliveryAttemptCount}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.deliveryFee)}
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
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Commission ledger
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Tracking</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Earned</th>
                  <th className="px-4 py-2.5">Paid</th>
                </tr>
              </thead>
              <tbody>
                {commissionRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-slate-500">
                      No commissions accrued yet.
                    </td>
                  </tr>
                ) : (
                  commissionRows.map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link
                          href={`/dashboard/logistics/shipments/${row.shipmentId}`}
                          className="text-brand-600 hover:underline"
                        >
                          {row.trackingNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums">
                        {formatMoney(row.amount)}
                      </td>
                      <td className="px-4 py-3">{row.commissionType}</td>
                      <td className="px-4 py-3">
                        {LOGISTICS_COMMISSION_STATUS_LABELS[
                          row.status as LogisticsCommissionStatus
                        ] ?? row.status}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {new Date(row.earnedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.paidAt
                          ? new Date(row.paidAt).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            <Link
              href="/dashboard/logistics/commissions"
              className="text-sm font-medium text-brand-600 hover:underline"
            >
              Manage commissions
            </Link>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              COD & remittance
            </h2>
            <p className="text-xs text-slate-500">
              Cash collected on delivery — remittance clears float held by the
              rider
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Tracking</th>
                  <th className="px-4 py-2.5">COD due</th>
                  <th className="px-4 py-2.5">Collected</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Collected at</th>
                  <th className="px-4 py-2.5">Settled at</th>
                </tr>
              </thead>
              <tbody>
                {codRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-slate-500">
                      No COD consignments for this rider.
                    </td>
                  </tr>
                ) : (
                  codRows.map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link
                          href={`/dashboard/logistics/shipments/${row.id}`}
                          className="text-brand-600 hover:underline"
                        >
                          {row.trackingNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.codAmount)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.codCollectedAmount)}
                      </td>
                      <td className="px-4 py-3">
                        {LOGISTICS_COD_STATUS_LABELS[
                          row.codStatus as LogisticsCodStatus
                        ] ?? row.codStatus}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.codCollectedAt
                          ? new Date(row.codCollectedAt).toLocaleString()
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.codSettledAt
                          ? new Date(row.codSettledAt).toLocaleString()
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            <Link
              href="/dashboard/logistics/cod"
              className="text-sm font-medium text-brand-600 hover:underline"
            >
              Open COD desk
            </Link>
          </div>
        </Card>
      </div>
    </LogisticsShell>
  );
}
