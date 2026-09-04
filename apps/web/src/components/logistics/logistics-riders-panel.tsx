'use client';

import {
  LOGISTICS_RIDER_STATUSES,
  LOGISTICS_RIDER_STATUS_LABELS,
  LOGISTICS_VEHICLE_TYPES,
  LOGISTICS_VEHICLE_TYPE_LABELS,
} from '@saas/constants';
import {
  useCreateLogisticsRider,
  useDeleteLogisticsRider,
  useLogisticsRiders,
  useUpdateLogisticsRider,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select } from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsRidersPanel() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useLogisticsRiders({
    page: 1,
    limit: 50,
    search: search || undefined,
  });
  const createRider = useCreateLogisticsRider();
  const updateRider = useUpdateLogisticsRider();
  const deleteRider = useDeleteLogisticsRider();
  const [showForm, setShowForm] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleType, setVehicleType] =
    useState<(typeof LOGISTICS_VEHICLE_TYPES)[number]>('motorcycle');
  const [status, setStatus] =
    useState<(typeof LOGISTICS_RIDER_STATUSES)[number]>('available');
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await createRider.mutateAsync({
        firstName,
        lastName,
        phone,
        vehicleType,
        status,
      });
      setFirstName('');
      setLastName('');
      setPhone('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create rider');
    }
  }

  async function setRiderStatus(
    id: string,
    next: (typeof LOGISTICS_RIDER_STATUSES)[number],
  ) {
    setStatusError(null);
    try {
      await updateRider.mutateAsync({ id, input: { status: next } });
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to update rider status',
      );
    }
  }

  return (
    <LogisticsShell
      title="Riders"
      description="Fleet roster — open a rider for assignment log, commissions, and COD remittance."
      action={
        <Button type="button" onClick={() => setShowForm((open) => !open)}>
          {showForm ? 'Close form' : 'Add rider'}
        </Button>
      }
    >
      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Input
            label="Search riders"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
        </div>
        {statusError ? (
          <p className="border-b border-red-100 px-4 py-2 text-sm text-red-600 dark:border-red-900/40">
            {statusError}
          </p>
        ) : null}
        <div className="overflow-x-auto">
          {isLoading ? (
            <p className="px-4 py-8 text-sm text-slate-500">Loading riders…</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data ?? []).map((rider, index) => (
                  <tr
                    key={rider.id}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="px-4 py-3 tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/logistics/riders/${rider.id}`}
                        className="font-medium text-brand-600 hover:underline"
                      >
                        {rider.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{rider.phone}</td>
                    <td className="px-4 py-3">
                      {LOGISTICS_VEHICLE_TYPE_LABELS[
                        rider.vehicleType as keyof typeof LOGISTICS_VEHICLE_TYPE_LABELS
                      ] ?? rider.vehicleType}
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        aria-label={`Status for ${rider.fullName}`}
                        value={rider.status}
                        disabled={updateRider.isPending}
                        onChange={(e) =>
                          void setRiderStatus(
                            rider.id,
                            e.target
                              .value as (typeof LOGISTICS_RIDER_STATUSES)[number],
                          )
                        }
                        className="max-w-[11rem]"
                      >
                        {LOGISTICS_RIDER_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {LOGISTICS_RIDER_STATUS_LABELS[item]}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/logistics/riders/${rider.id}`}
                          className="inline-flex items-center rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          Profile
                        </Link>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void deleteRider.mutateAsync(rider.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(data?.data ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No riders yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {showForm ? (
        <Card className="mt-4">
          <CardBody>
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              New rider
            </h3>
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => void onCreate(e)}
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
              <Select
                label="Vehicle type"
                value={vehicleType}
                onChange={(e) =>
                  setVehicleType(
                    e.target.value as (typeof LOGISTICS_VEHICLE_TYPES)[number],
                  )
                }
              >
                {LOGISTICS_VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {LOGISTICS_VEHICLE_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
              <Select
                label="Status"
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as (typeof LOGISTICS_RIDER_STATUSES)[number],
                  )
                }
              >
                {LOGISTICS_RIDER_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {LOGISTICS_RIDER_STATUS_LABELS[item]}
                  </option>
                ))}
              </Select>
              {error ? (
                <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
              ) : null}
              <div className="sm:col-span-2">
                <Button type="submit" disabled={createRider.isPending}>
                  {createRider.isPending ? 'Saving…' : 'Save rider'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}
    </LogisticsShell>
  );
}
