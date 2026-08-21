'use client';

import {
  useCreateLogisticsZone,
  useGeoLgas,
  useGeoStates,
  useLogisticsHubOptions,
  useLogisticsZones,
  useUpdateLogisticsZone,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select } from '@saas/ui';
import { FormEvent, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsZonesPanel() {
  const [search, setSearch] = useState('');
  const { data, isLoading } = useLogisticsZones({
    page: 1,
    limit: 50,
    search: search || undefined,
  });
  const { data: hubs = [] } = useLogisticsHubOptions();
  const { data: states = [] } = useGeoStates();
  const createZone = useCreateLogisticsZone();
  const updateZone = useUpdateLogisticsZone();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [stateId, setStateId] = useState('');
  const [state, setState] = useState('');
  const [lgaId, setLgaId] = useState('');
  const [lga, setLga] = useState('');
  const [baseDeliveryFee, setBaseDeliveryFee] = useState('0');
  const [hubId, setHubId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const { data: lgas = [] } = useGeoLgas(stateId || undefined);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await createZone.mutateAsync({
        name,
        code,
        state: state || undefined,
        lga: lga || undefined,
        baseDeliveryFee: Number(baseDeliveryFee) || 0,
        hubId: hubId || undefined,
      });
      setName('');
      setCode('');
      setStateId('');
      setState('');
      setLgaId('');
      setLga('');
      setBaseDeliveryFee('0');
      setHubId('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create zone');
    }
  }

  async function setZoneActive(id: string, isActive: boolean) {
    setStatusError(null);
    try {
      await updateZone.mutateAsync({ id, input: { isActive } });
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to update zone status',
      );
    }
  }

  return (
    <LogisticsShell
      title="Zones"
      description="Coverage areas and base fees — deactivate zones without deleting pricing history."
      action={
        <Button type="button" onClick={() => setShowForm((open) => !open)}>
          {showForm ? 'Close form' : 'Add zone'}
        </Button>
      }
    >
      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Input
            label="Search zones"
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
            <p className="px-4 py-8 text-sm text-slate-500">Loading zones…</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Coverage</th>
                  <th className="px-4 py-3">Base fee</th>
                  <th className="px-4 py-3">Hub</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(data?.data ?? []).map((zone, index) => (
                  <tr
                    key={zone.id}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="px-4 py-3 tabular-nums text-slate-500">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3 font-medium">{zone.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{zone.code}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {[zone.lga, zone.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      ₦{zone.baseDeliveryFee.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{zone.hub?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          zone.isActive
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : 'font-medium text-slate-500'
                        }
                      >
                        {zone.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {zone.isActive ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updateZone.isPending}
                          onClick={() => void setZoneActive(zone.id, false)}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={updateZone.isPending}
                          onClick={() => void setZoneActive(zone.id, true)}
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
                      colSpan={7}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No zones yet.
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
              New zone
            </h3>
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => void onCreate(e)}
            >
              <Input
                required
                label="Zone name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                required
                label="Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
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
              <Input
                type="number"
                min={0}
                step="0.01"
                label="Base delivery fee (₦)"
                value={baseDeliveryFee}
                onChange={(e) => setBaseDeliveryFee(e.target.value)}
              />
              <Select
                label="Linked hub"
                value={hubId}
                onChange={(e) => setHubId(e.target.value)}
              >
                <option value="">None (optional)</option>
                {hubs.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name} ({hub.code})
                  </option>
                ))}
              </Select>
              {error ? (
                <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
              ) : null}
              <div className="sm:col-span-2">
                <Button type="submit" disabled={createZone.isPending}>
                  {createZone.isPending ? 'Saving…' : 'Save zone'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}
    </LogisticsShell>
  );
}
