'use client';

import {
  LOGISTICS_COMMISSION_TYPES,
  LOGISTICS_COMMISSION_TYPE_LABELS,
} from '@saas/constants';
import { useLogisticsSettings, useUpdateLogisticsSettings } from '@saas/hooks';
import { Button, Card, CardBody, Checkbox, Input } from '@saas/ui';
import { FormEvent, useEffect, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsSettingsPanel() {
  const { data, isLoading } = useLogisticsSettings();
  const update = useUpdateLogisticsSettings();
  const [trackingPrefix, setTrackingPrefix] = useState('LGS');
  const [currencyCode, setCurrencyCode] = useState('NGN');
  const [allowCod, setAllowCod] = useState(true);
  const [requireWeight, setRequireWeight] = useState(false);
  const [requireDimensions, setRequireDimensions] = useState(false);
  const [maxDeliveryAttempts, setMaxDeliveryAttempts] = useState('3');
  const [defaultBaseFee, setDefaultBaseFee] = useState('1500');
  const [pricePerKg, setPricePerKg] = useState('100');
  const [pricePerKm, setPricePerKm] = useState('50');
  const [expressSurcharge, setExpressSurcharge] = useState('500');
  const [sameDaySurcharge, setSameDaySurcharge] = useState('1500');
  const [insuranceRatePercent, setInsuranceRatePercent] = useState('1');
  const [defaultCommissionType, setDefaultCommissionType] =
    useState<(typeof LOGISTICS_COMMISSION_TYPES)[number]>('fixed');
  const [defaultCommissionValue, setDefaultCommissionValue] = useState('500');
  const [mapProvider, setMapProvider] = useState('osm');
  const [enableLiveRiderTracking, setEnableLiveRiderTracking] = useState(false);
  const [defaultMapLat, setDefaultMapLat] = useState('9.082');
  const [defaultMapLng, setDefaultMapLng] = useState('8.6753');
  const [defaultMapZoom, setDefaultMapZoom] = useState('6');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setTrackingPrefix(data.trackingPrefix);
    setCurrencyCode(data.currencyCode);
    setAllowCod(data.allowCod);
    setRequireWeight(data.requireWeight);
    setRequireDimensions(data.requireDimensions);
    setMaxDeliveryAttempts(String(data.maxDeliveryAttempts));
    setDefaultBaseFee(String(data.defaultBaseFee));
    setPricePerKg(String(data.pricePerKg));
    setPricePerKm(String(data.pricePerKm));
    setExpressSurcharge(String(data.expressSurcharge));
    setSameDaySurcharge(String(data.sameDaySurcharge));
    setInsuranceRatePercent(String(data.insuranceRatePercent));
    setDefaultCommissionType(
      (data.defaultCommissionType as (typeof LOGISTICS_COMMISSION_TYPES)[number]) ||
        'fixed',
    );
    setDefaultCommissionValue(String(data.defaultCommissionValue));
    setMapProvider(data.mapProvider || 'osm');
    setEnableLiveRiderTracking(Boolean(data.enableLiveRiderTracking));
    setDefaultMapLat(String(data.defaultMapLat));
    setDefaultMapLng(String(data.defaultMapLng));
    setDefaultMapZoom(String(data.defaultMapZoom));
  }, [data]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    await update.mutateAsync({
      trackingPrefix,
      currencyCode,
      allowCod,
      requireWeight,
      requireDimensions,
      maxDeliveryAttempts: Number(maxDeliveryAttempts) || 3,
      defaultBaseFee: Number(defaultBaseFee) || 0,
      pricePerKg: Number(pricePerKg) || 0,
      pricePerKm: Number(pricePerKm) || 0,
      expressSurcharge: Number(expressSurcharge) || 0,
      sameDaySurcharge: Number(sameDaySurcharge) || 0,
      insuranceRatePercent: Number(insuranceRatePercent) || 0,
      defaultCommissionType,
      defaultCommissionValue: Number(defaultCommissionValue) || 0,
      mapProvider: mapProvider as 'osm' | 'google' | 'mapbox',
      enableLiveRiderTracking,
      defaultMapLat: Number(defaultMapLat) || 9.082,
      defaultMapLng: Number(defaultMapLng) || 8.6753,
      defaultMapZoom: Number(defaultMapZoom) || 6,
    });
    setMessage('Settings saved.');
  }

  return (
    <LogisticsShell
      title="Logistics settings"
      description="Configure tracking, pricing defaults, COD, and commissions."
    >
      {isLoading || !data ? (
        <p className="text-sm text-slate-500">Loading settings…</p>
      ) : (
        <form onSubmit={(event) => void onSubmit(event)} className="space-y-4">
          <Card>
            <CardBody className="space-y-4">
              <h3 className="text-sm font-semibold">General</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Tracking prefix
                  </span>
                  <Input
                    value={trackingPrefix}
                    onChange={(e) =>
                      setTrackingPrefix(e.target.value.toUpperCase())
                    }
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Currency
                  </span>
                  <Input
                    value={currencyCode}
                    onChange={(e) =>
                      setCurrencyCode(e.target.value.toUpperCase())
                    }
                    maxLength={3}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Max delivery attempts
                  </span>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={maxDeliveryAttempts}
                    onChange={(e) => setMaxDeliveryAttempts(e.target.value)}
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <Checkbox
                  checked={allowCod}
                  onChange={(e) => setAllowCod(e.target.checked)}
                />
                Allow cash on delivery (COD)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <Checkbox
                  checked={requireWeight}
                  onChange={(e) => setRequireWeight(e.target.checked)}
                />
                Require package weight
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <Checkbox
                  checked={requireDimensions}
                  onChange={(e) => setRequireDimensions(e.target.checked)}
                />
                Require package dimensions
              </label>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-4">
              <h3 className="text-sm font-semibold">Default pricing</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Base fee (₦)</span>
                  <Input
                    type="number"
                    min={0}
                    value={defaultBaseFee}
                    onChange={(e) => setDefaultBaseFee(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Price / kg</span>
                  <Input
                    type="number"
                    min={0}
                    value={pricePerKg}
                    onChange={(e) => setPricePerKg(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Price / km</span>
                  <Input
                    type="number"
                    min={0}
                    value={pricePerKm}
                    onChange={(e) => setPricePerKm(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Express surcharge</span>
                  <Input
                    type="number"
                    min={0}
                    value={expressSurcharge}
                    onChange={(e) => setExpressSurcharge(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Same-day surcharge</span>
                  <Input
                    type="number"
                    min={0}
                    value={sameDaySurcharge}
                    onChange={(e) => setSameDaySurcharge(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Insurance rate %</span>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={insuranceRatePercent}
                    onChange={(e) => setInsuranceRatePercent(e.target.value)}
                  />
                </label>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-4">
              <h3 className="text-sm font-semibold">Rider commissions</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Commission type</span>
                  <select
                    value={defaultCommissionType}
                    onChange={(e) =>
                      setDefaultCommissionType(
                        e.target
                          .value as (typeof LOGISTICS_COMMISSION_TYPES)[number],
                      )
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    {LOGISTICS_COMMISSION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {LOGISTICS_COMMISSION_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">
                    {defaultCommissionType === 'percent_of_fee'
                      ? 'Percent of delivery fee'
                      : 'Fixed amount (₦)'}
                  </span>
                  <Input
                    type="number"
                    min={0}
                    value={defaultCommissionValue}
                    onChange={(e) => setDefaultCommissionValue(e.target.value)}
                  />
                </label>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-4">
              <h3 className="text-sm font-semibold">Maps</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Map provider</span>
                  <select
                    value={mapProvider}
                    onChange={(e) => setMapProvider(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="osm">OpenStreetMap (default)</option>
                    <option value="google">Google (coming soon)</option>
                    <option value="mapbox">Mapbox (coming soon)</option>
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Default zoom</span>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={defaultMapZoom}
                    onChange={(e) => setDefaultMapZoom(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Default latitude</span>
                  <Input
                    type="number"
                    step="any"
                    value={defaultMapLat}
                    onChange={(e) => setDefaultMapLat(e.target.value)}
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-medium">Default longitude</span>
                  <Input
                    type="number"
                    step="any"
                    value={defaultMapLng}
                    onChange={(e) => setDefaultMapLng(e.target.value)}
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <Checkbox
                  checked={enableLiveRiderTracking}
                  onChange={(e) => setEnableLiveRiderTracking(e.target.checked)}
                />
                Enable live rider tracking (opt-in; tracking not active yet)
              </label>
            </CardBody>
          </Card>

          {message ? (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              {message}
            </p>
          ) : null}

          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? 'Saving…' : 'Save settings'}
          </Button>
        </form>
      )}
    </LogisticsShell>
  );
}
