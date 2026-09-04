'use client';

import {
  useCreateLogisticsPricingRule,
  useLogisticsPricingRules,
  useLogisticsZoneOptions,
  useQuoteLogisticsPricing,
} from '@saas/hooks';
import { Button, Card, CardBody, Input } from '@saas/ui';
import { FormEvent, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsPricingPanel() {
  const { data, isLoading } = useLogisticsPricingRules({ page: 1, limit: 50 });
  const { data: zones = [] } = useLogisticsZoneOptions();
  const createRule = useCreateLogisticsPricingRule();
  const quote = useQuoteLogisticsPricing();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [basePrice, setBasePrice] = useState('1500');
  const [pricePerKg, setPricePerKg] = useState('100');
  const [destinationZoneId, setDestinationZoneId] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [distanceKm, setDistanceKm] = useState('5');
  const [quoteResult, setQuoteResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await createRule.mutateAsync({
        name,
        basePrice: Number(basePrice) || 0,
        pricePerKg: Number(pricePerKg) || 0,
        destinationZoneId: destinationZoneId || undefined,
      });
      setName('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create rule');
    }
  }

  async function onQuote() {
    setError(null);
    try {
      const result = await quote.mutateAsync({
        weightKg: Number(weightKg) || 0,
        distanceKm: Number(distanceKm) || 0,
        destinationZoneId: destinationZoneId || undefined,
        priority: 'standard',
        packageType: 'parcel',
      });
      setQuoteResult(
        `₦${result.deliveryFee.toLocaleString()} delivery` +
          (result.matchedRuleName
            ? ` · rule: ${result.matchedRuleName}`
            : ' · defaults'),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quote failed');
    }
  }

  return (
    <LogisticsShell
      title="Pricing"
      description="Configure delivery fee rules and preview quotes."
      action={
        <Button type="button" onClick={() => setShowForm((open) => !open)}>
          {showForm ? 'Close form' : 'Add rule'}
        </Button>
      }
    >
      <Card className="mb-4">
        <CardBody className="grid gap-3 sm:grid-cols-4">
          <Input
            type="number"
            min={0}
            step="0.1"
            placeholder="Weight (kg)"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
          />
          <Input
            type="number"
            min={0}
            step="0.1"
            placeholder="Distance (km)"
            value={distanceKm}
            onChange={(e) => setDistanceKm(e.target.value)}
          />
          <select
            value={destinationZoneId}
            onChange={(e) => setDestinationZoneId(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Any / no zone</option>
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            disabled={quote.isPending}
            onClick={() => void onQuote()}
          >
            {quote.isPending ? 'Quoting…' : 'Preview quote'}
          </Button>
          {quoteResult ? (
            <p className="sm:col-span-4 text-sm font-medium text-slate-700 dark:text-slate-200">
              {quoteResult}
            </p>
          ) : null}
        </CardBody>
      </Card>

      {showForm ? (
        <Card className="mb-4">
          <CardBody>
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => void onCreate(e)}
            >
              <Input
                required
                placeholder="Rule name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <select
                value={destinationZoneId}
                onChange={(e) => setDestinationZoneId(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Destination zone (optional)</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                min={0}
                placeholder="Base price"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
              />
              <Input
                type="number"
                min={0}
                placeholder="Price per kg"
                value={pricePerKg}
                onChange={(e) => setPricePerKg(e.target.value)}
              />
              {error ? (
                <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
              ) : null}
              <div className="sm:col-span-2">
                <Button type="submit" disabled={createRule.isPending}>
                  {createRule.isPending ? 'Saving…' : 'Save rule'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading rules…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Zone</th>
                <th className="px-4 py-3">Base</th>
                <th className="px-4 py-3">Per kg</th>
                <th className="px-4 py-3">Active</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((rule, index) => (
                <tr
                  key={rule.id}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <td className="px-4 py-3 tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3 font-medium">{rule.name}</td>
                  <td className="px-4 py-3">
                    {rule.destinationZone?.name ?? 'Any'}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    ₦{rule.basePrice.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    ₦{rule.pricePerKg.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">{rule.isActive ? 'Yes' : 'No'}</td>
                </tr>
              ))}
              {(data?.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No pricing rules yet — defaults from Settings apply.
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
