'use client';

import { getLogisticsStatusLabel } from '@saas/constants';
import {
  useCreateLogisticsDeliveryRun,
  useLogisticsDispatchBoard,
  useLogisticsDispatchQueue,
  useLogisticsMapMarkers,
  useLogisticsRiderOptions,
} from '@saas/hooks';
import { Button, Card, CardBody, Input } from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { LogisticsMap } from './logistics-map';
import { LogisticsShell } from './logistics-shell';

export function LogisticsDispatchPanel() {
  const [search, setSearch] = useState('');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [riderId, setRiderId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: board } = useLogisticsDispatchBoard();
  const { data: queue, isLoading } = useLogisticsDispatchQueue({
    page: 1,
    limit: 50,
    search: search || undefined,
    unassignedOnly: unassignedOnly || undefined,
  });
  const { data: mapView } = useLogisticsMapMarkers();
  const { data: riders = [] } = useLogisticsRiderOptions();
  const createRun = useCreateLogisticsDeliveryRun();

  const selectedCount = selected.length;
  const kpis = useMemo(
    () => [
      { label: 'Pending pickup', value: board?.pendingPickup ?? 0 },
      { label: 'Ready to dispatch', value: board?.readyForDispatch ?? 0 },
      { label: 'Out for delivery', value: board?.outForDelivery ?? 0 },
      { label: 'Unassigned', value: board?.unassigned ?? 0 },
      { label: 'Available riders', value: board?.availableRiders ?? 0 },
      { label: 'Active runs', value: board?.activeRuns ?? 0 },
    ],
    [board],
  );

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function createDeliveryRun() {
    setError(null);
    if (selected.length === 0) {
      setError('Select at least one shipment');
      return;
    }
    try {
      await createRun.mutateAsync({
        shipmentIds: selected,
        riderId: riderId || undefined,
      });
      setSelected([]);
      setRiderId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create run');
    }
  }

  return (
    <LogisticsShell
      title="Dispatch"
      description="Queue shipments and build delivery runs."
      action={
        <Button
          type="button"
          disabled={createRun.isPending || selectedCount === 0}
          onClick={() => void createDeliveryRun()}
        >
          {createRun.isPending ? 'Creating…' : `Create run (${selectedCount})`}
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardBody>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {kpi.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {kpi.value}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="mt-4">
        <LogisticsMap
          markers={(mapView?.markers ?? []).map((marker) => ({
            id: marker.id,
            lat: marker.lat,
            lng: marker.lng,
            label: marker.label,
            kind: marker.kind,
          }))}
          center={mapView?.center}
          zoom={mapView?.zoom ?? 6}
          height={360}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <Input
            placeholder="Search queue…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={unassignedOnly}
            onChange={(e) => setUnassignedOnly(e.target.checked)}
          />
          Unassigned only
        </label>
        <select
          value={riderId}
          onChange={(e) => setRiderId(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">Assign rider (optional)</option>
          {riders.map((rider) => (
            <option key={rider.id} value={rider.id}>
              {rider.fullName}
            </option>
          ))}
        </select>
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}

      {isLoading ? (
        <p className="mt-4 text-sm text-slate-500">Loading dispatch queue…</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-3"> </th>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Tracking</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Rider</th>
                <th className="px-4 py-3">Hub / Zone</th>
              </tr>
            </thead>
            <tbody>
              {(queue?.data ?? []).map((shipment, index) => (
                <tr
                  key={shipment.id}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.includes(shipment.id)}
                      onChange={() => toggle(shipment.id)}
                    />
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/logistics/shipments/${shipment.id}`}
                      className="font-mono text-xs text-brand-700 hover:underline dark:text-brand-300"
                    >
                      {shipment.trackingNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{shipment.recipient.name}</p>
                    <p className="text-xs text-slate-500">
                      {shipment.recipient.phone}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {getLogisticsStatusLabel(shipment.status)}
                  </td>
                  <td className="px-4 py-3">
                    {shipment.assignedRider?.fullName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {[shipment.currentHub?.code, shipment.destinationZone?.code]
                      .filter(Boolean)
                      .join(' → ') || '—'}
                  </td>
                </tr>
              ))}
              {(queue?.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Dispatch queue is empty.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </LogisticsShell>
  );
}
