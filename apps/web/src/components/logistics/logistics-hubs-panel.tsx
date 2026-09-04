'use client';

import {
  LOGISTICS_HUB_STATUSES,
  LOGISTICS_HUB_STATUS_LABELS,
} from '@saas/constants';
import {
  useCreateLogisticsHub,
  useGeoLgas,
  useGeoStates,
  useLogisticsHubs,
  useUpdateLogisticsHub,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select } from '@saas/ui';
import { FormEvent, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsHubsPanel() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useLogisticsHubs({
    page: 1,
    limit: 50,
    search: search || undefined,
  });
  const { data: states = [] } = useGeoStates();
  const createHub = useCreateLogisticsHub();
  const updateHub = useUpdateLogisticsHub();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateId, setStateId] = useState('');
  const [state, setState] = useState('');
  const [lgaId, setLgaId] = useState('');
  const [lga, setLga] = useState('');
  const [status, setStatus] =
    useState<(typeof LOGISTICS_HUB_STATUSES)[number]>('active');
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const { data: lgas = [] } = useGeoLgas(stateId || undefined);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await createHub.mutateAsync({
        name,
        code,
        addressLine1,
        city: city || undefined,
        state: state || undefined,
        lga: lga || undefined,
        status,
      });
      setName('');
      setCode('');
      setAddressLine1('');
      setCity('');
      setStateId('');
      setState('');
      setLgaId('');
      setLga('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create hub');
    }
  }

  async function setHubStatus(
    id: string,
    next: (typeof LOGISTICS_HUB_STATUSES)[number],
  ) {
    setStatusError(null);
    try {
      await updateHub.mutateAsync({ id, input: { status: next } });
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to update hub status',
      );
    }
  }

  return (
    <LogisticsShell
      title="Hubs"
      description="Origin/destination branches — activate or suspend without losing history."
      action={
        <Button type="button" onClick={() => setShowForm((open) => !open)}>
          {showForm ? 'Close form' : 'Add hub'}
        </Button>
      }
    >
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Input
            label="Search hubs"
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
            <p className="px-4 py-8 text-sm text-slate-500">Loading hubs…</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data ?? []).map((hub, index) => (
                  <tr
                    key={hub.id}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="px-4 py-3 tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3 font-medium">{hub.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{hub.code}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {[hub.city, hub.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        aria-label={`Status for ${hub.name}`}
                        value={hub.status}
                        disabled={updateHub.isPending}
                        onChange={(e) =>
                          void setHubStatus(
                            hub.id,
                            e.target
                              .value as (typeof LOGISTICS_HUB_STATUSES)[number],
                          )
                        }
                        className="max-w-[10rem]"
                      >
                        {LOGISTICS_HUB_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {LOGISTICS_HUB_STATUS_LABELS[item]}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hub.status === 'active' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updateHub.isPending}
                          onClick={() => void setHubStatus(hub.id, 'inactive')}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={updateHub.isPending}
                          onClick={() => void setHubStatus(hub.id, 'active')}
                        >
                          Activate
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {(data?.data ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No hubs yet. Add your first sorting / handoff branch.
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
              New hub
            </h3>
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => void onCreate(e)}
            >
              <Input
                required
                label="Hub name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                required
                label="Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <Input
                required
                label="Address"
                className="sm:col-span-2"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
              />
              <Input
                label="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Select
                label="State"
                value={stateId}
                onChange={(e) => {
                  const next = e.target.value;
                  const match = states.find((item) => item.id === next);
                  setStateId(next);
                  setState(match?.name ?? '');
                  setLgaId('');
                  setLga('');
                }}
              >
                <option value="">Select state</option>
                {states.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
              <Select
                label="LGA"
                value={lgaId}
                disabled={!stateId}
                onChange={(e) => {
                  const next = e.target.value;
                  const match = lgas.find((item) => item.id === next);
                  setLgaId(next);
                  setLga(match?.name ?? '');
                }}
              >
                <option value="">
                  {stateId ? 'Select LGA' : 'Select state first'}
                </option>
                {lgas.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Status"
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as (typeof LOGISTICS_HUB_STATUSES)[number],
                  )
                }
              >
                {LOGISTICS_HUB_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {LOGISTICS_HUB_STATUS_LABELS[item]}
                  </option>
                ))}
              </Select>
              {error ? (
                <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
              ) : null}
              <div className="sm:col-span-2">
                <Button type="submit" disabled={createHub.isPending}>
                  {createHub.isPending ? 'Saving…' : 'Save hub'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}
    </LogisticsShell>
  );
}
