'use client';

import {
  getLogisticsStatusLabel,
  LOGISTICS_FAILURE_REASONS,
  LOGISTICS_FAILURE_REASON_LABELS,
  LOGISTICS_STATUS_TRANSITIONS,
  type LogisticsFailureReason,
  type LogisticsShipmentStatus,
} from '@saas/constants';
import {
  useAssignLogisticsRider,
  useCollectLogisticsCod,
  useRemitLogisticsCod,
  useLogisticsDeliver,
  useLogisticsFailDelivery,
  useLogisticsHubOptions,
  useLogisticsMapMarkers,
  useLogisticsOutForDelivery,
  useLogisticsPickup,
  useLogisticsReturn,
  useLogisticsRiderOptions,
  useLogisticsShipment,
  useLogisticsZoneOptions,
  useMoveShipmentToHub,
  useSetShipmentZone,
  useSettleLogisticsCod,
  useTransitionLogisticsShipment,
  useNotifyLogisticsShipment,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select, Textarea } from '@saas/ui';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { LogisticsMap } from './logistics-map';
import { LogisticsShell } from './logistics-shell';
import {
  LogisticsSmsChannelControls,
  useLogisticsSmsChannel,
} from './logistics-sms-channel-controls';
import { LogisticsTrackingTimeline } from './logistics-tracking-timeline';

export function LogisticsShipmentDetailPanel({ id }: { id: string }) {
  const { data: shipment, isLoading } = useLogisticsShipment(id);
  const { data: riders = [] } = useLogisticsRiderOptions();
  const { data: hubs = [] } = useLogisticsHubOptions();
  const { data: zones = [] } = useLogisticsZoneOptions();
  const { data: mapView } = useLogisticsMapMarkers(
    { shipmentId: id },
    Boolean(id),
  );
  const transition = useTransitionLogisticsShipment();
  const assignRider = useAssignLogisticsRider();
  const pickup = useLogisticsPickup();
  const outForDelivery = useLogisticsOutForDelivery();
  const deliver = useLogisticsDeliver();
  const failDelivery = useLogisticsFailDelivery();
  const initiateReturn = useLogisticsReturn();
  const moveToHub = useMoveShipmentToHub();
  const setZone = useSetShipmentZone();
  const collectCod = useCollectLogisticsCod();
  const remitCod = useRemitLogisticsCod();
  const settleCod = useSettleLogisticsCod();
  const notifyShipment = useNotifyLogisticsShipment();

  const [nextStatus, setNextStatus] = useState('');
  const [riderId, setRiderId] = useState('');
  const [hubId, setHubId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [failReason, setFailReason] = useState<LogisticsFailureReason>(
    'recipient_unavailable',
  );
  const [returnReason, setReturnReason] = useState('');
  const [notifyAudience, setNotifyAudience] = useState<
    'sender' | 'recipient' | 'both'
  >('both');
  const [notifyChannel, setNotifyChannel] = useState<'email' | 'sms' | 'both'>(
    'email',
  );
  const [notifyMessage, setNotifyMessage] = useState('');
  const [notifySenderId, setNotifySenderId] = useState('');
  const [notifyHint, setNotifyHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const smsGate = useLogisticsSmsChannel(notifyChannel);
  const fallbackToEmail = useCallback(() => setNotifyChannel('email'), []);

  useEffect(() => {
    if (!shipment) return;
    setHubId(shipment.currentHubId ?? '');
    setZoneId(shipment.destinationZoneId ?? '');
    setRiderId(shipment.assignedRiderId ?? '');
  }, [
    shipment?.id,
    shipment?.currentHubId,
    shipment?.destinationZoneId,
    shipment?.assignedRiderId,
  ]);

  if (isLoading || !shipment) {
    return (
      <LogisticsShell title="Shipment" description="Loading shipment details…">
        <p className="text-sm text-slate-500">Loading…</p>
      </LogisticsShell>
    );
  }

  const allowed =
    LOGISTICS_STATUS_TRANSITIONS[shipment.status as LogisticsShipmentStatus] ??
    [];

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setNotes('');
      setLocation('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <LogisticsShell
      title={shipment.trackingNumber}
      description={`${getLogisticsStatusLabel(shipment.status)} · ${shipment.recipient.name}`}
      action={
        <Link
          href={`/track/${encodeURIComponent(shipment.trackingNumber)}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-700"
        >
          Open public track
        </Link>
      }
    >
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardBody className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Sender
                </h3>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {shipment.sender.name}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {shipment.sender.phone}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {shipment.sender.addressLine1}
                  {shipment.sender.landmark
                    ? ` · ${shipment.sender.landmark}`
                    : ''}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Recipient
                </h3>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {shipment.recipient.name}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {shipment.recipient.phone}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {shipment.recipient.addressLine1}
                  {shipment.recipient.landmark
                    ? ` · ${shipment.recipient.landmark}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs uppercase text-slate-500">Rider</p>
                <p className="font-medium">
                  {shipment.assignedRider?.fullName ?? 'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Current hub</p>
                <p className="font-medium">
                  {shipment.currentHub
                    ? `${shipment.currentHub.name} (${shipment.currentHub.code})`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Dest. zone</p>
                <p className="font-medium">
                  {shipment.destinationZone
                    ? `${shipment.destinationZone.name} (${shipment.destinationZone.code})`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">COD</p>
                <p className="font-medium tabular-nums">
                  {shipment.codAmount > 0
                    ? `₦${shipment.codCollectedAmount.toLocaleString()} / ₦${shipment.codAmount.toLocaleString()} (${shipment.codStatus})`
                    : 'N/A'}
                </p>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Map
                </h3>
                {mapView?.distanceKm != null ? (
                  <p className="text-xs text-slate-500">
                    ~{mapView.distanceKm.toFixed(1)} km pickup → delivery
                  </p>
                ) : null}
              </div>
              <LogisticsMap
                markers={(mapView?.markers ?? []).map((marker) => ({
                  id: marker.id,
                  lat: marker.lat,
                  lng: marker.lng,
                  label: marker.label,
                  kind: marker.kind,
                }))}
                center={mapView?.center}
                zoom={mapView?.zoom ?? 12}
                height={280}
              />
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tracking timeline
              </h3>
              <LogisticsTrackingTimeline events={shipment.events ?? []} />
            </div>
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-3">
              <h3 className="text-sm font-semibold">Assign rider</h3>
              <select
                value={riderId || shipment.assignedRiderId || ''}
                onChange={(e) => setRiderId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select rider</option>
                {riders.map((rider) => (
                  <option key={rider.id} value={rider.id}>
                    {rider.fullName} · {rider.phone}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                disabled={busy || !(riderId || shipment.assignedRiderId)}
                onClick={() =>
                  void run(() =>
                    assignRider.mutateAsync({
                      id,
                      input: {
                        riderId: riderId || shipment.assignedRiderId!,
                        notes: notes || undefined,
                        location: location || undefined,
                      },
                    }),
                  )
                }
                className="w-full"
              >
                Assign / reassign
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h3 className="text-sm font-semibold">Notify parties</h3>
              <Select
                label="Audience"
                value={notifyAudience}
                onChange={(e) =>
                  setNotifyAudience(
                    e.target.value as 'sender' | 'recipient' | 'both',
                  )
                }
              >
                <option value="both">Sender & recipient</option>
                <option value="sender">Sender only</option>
                <option value="recipient">Recipient only</option>
              </Select>
              <Select
                label="Channel"
                value={notifyChannel}
                onChange={(e) =>
                  setNotifyChannel(e.target.value as 'email' | 'sms' | 'both')
                }
              >
                <option value="email">Email only</option>
                {!smsGate.smsBlocked ? (
                  <>
                    <option value="sms">SMS only</option>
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
              <Textarea
                label="Custom message (optional)"
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
                rows={3}
              />
              {notifyHint ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  {notifyHint}
                </p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                disabled={
                  busy ||
                  notifyShipment.isPending ||
                  (smsGate.smsChannel &&
                    (!smsGate.canSendSms || !notifySenderId))
                }
                className="w-full"
                onClick={() =>
                  void run(async () => {
                    if (
                      smsGate.smsChannel &&
                      (!smsGate.canSendSms || !notifySenderId)
                    ) {
                      throw new Error(
                        'SMS needs Bulk SMS addon, approved sender ID, and wallet balance.',
                      );
                    }
                    const result = await notifyShipment.mutateAsync({
                      id,
                      input: {
                        audience: notifyAudience,
                        channel: notifyChannel,
                        message: notifyMessage || undefined,
                        senderId: smsGate.smsChannel
                          ? notifySenderId
                          : undefined,
                      },
                    });
                    const sent = result.results
                      .map(
                        (row) =>
                          `${row.audience}: email ${row.emailSent ? '✓' : '—'}, sms ${row.smsSent ? '✓' : '—'}`,
                      )
                      .join(' · ');
                    setNotifyHint(sent);
                  })
                }
              >
                {notifyShipment.isPending ? 'Sending…' : 'Send notification'}
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h3 className="text-sm font-semibold">Hub & zone</h3>
              <select
                value={hubId}
                onChange={(e) => setHubId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select hub</option>
                {hubs.map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name} ({hub.code})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                disabled={busy || !hubId}
                onClick={() =>
                  void run(() =>
                    moveToHub.mutateAsync({
                      id,
                      input: {
                        hubId,
                        notes: notes || undefined,
                        location: location || undefined,
                      },
                    }),
                  )
                }
                className="w-full"
              >
                Move to hub
              </Button>
              <select
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">No destination zone</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name} ({zone.code})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void run(() =>
                    setZone.mutateAsync({
                      id,
                      input: {
                        zoneId: zoneId || null,
                      },
                    }),
                  )
                }
                className="w-full"
              >
                Save destination zone
              </Button>
            </CardBody>
          </Card>

          {shipment.codAmount > 0 ? (
            <Card>
              <CardBody className="space-y-3">
                <h3 className="text-sm font-semibold">COD</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  ₦{shipment.codCollectedAmount.toLocaleString()} collected of ₦
                  {shipment.codAmount.toLocaleString()} · {shipment.codStatus}
                </p>
                {shipment.codCollectedAmount < shipment.codAmount &&
                ['pending', 'assigned', 'partially_collected'].includes(
                  shipment.codStatus,
                ) ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        collectCod.mutateAsync({
                          id,
                          input: {
                            amount:
                              shipment.codAmount - shipment.codCollectedAmount,
                            paymentMethod: 'cash',
                            riderId: shipment.assignedRiderId ?? undefined,
                          },
                        }),
                      )
                    }
                    className="w-full"
                  >
                    Collect remaining COD
                  </Button>
                ) : null}
                {['collected', 'partially_collected'].includes(
                  shipment.codStatus,
                ) ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(() =>
                          remitCod.mutateAsync({
                            id,
                            input: {
                              amount: shipment.codCollectedAmount,
                              paymentMethod: 'cash',
                            },
                          }),
                        )
                      }
                      className="w-full"
                    >
                      Remit COD to office
                    </Button>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(() => settleCod.mutateAsync({ id, input: {} }))
                      }
                      className="w-full"
                    >
                      Settle COD
                    </Button>
                  </>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardBody className="space-y-2">
              <h3 className="text-sm font-semibold">Operations</h3>
              <Input
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Textarea
                placeholder="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="grid gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      pickup.mutateAsync({
                        id,
                        input: {
                          location: location || undefined,
                          notes: notes || undefined,
                        },
                      }),
                    )
                  }
                >
                  Confirm pickup
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      outForDelivery.mutateAsync({
                        id,
                        input: {
                          location: location || undefined,
                          notes: notes || undefined,
                        },
                      }),
                    )
                  }
                >
                  Out for delivery
                </Button>
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(() =>
                      deliver.mutateAsync({
                        id,
                        input: {
                          location: location || undefined,
                          notes: notes || undefined,
                        },
                      }),
                    )
                  }
                >
                  Mark delivered
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h3 className="text-sm font-semibold">Failed delivery</h3>
              <select
                value={failReason}
                onChange={(e) =>
                  setFailReason(e.target.value as LogisticsFailureReason)
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                {LOGISTICS_FAILURE_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {LOGISTICS_FAILURE_REASON_LABELS[reason]}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void run(() =>
                    failDelivery.mutateAsync({
                      id,
                      input: {
                        reason: failReason,
                        notes: notes || undefined,
                        location: location || undefined,
                      },
                    }),
                  )
                }
                className="w-full"
              >
                Record failed attempt
              </Button>
              <Input
                placeholder="Return reason"
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                disabled={busy || !returnReason.trim()}
                onClick={() =>
                  void run(() =>
                    initiateReturn.mutateAsync({
                      id,
                      input: {
                        reason: returnReason.trim(),
                        notes: notes || undefined,
                        location: location || undefined,
                      },
                    }),
                  )
                }
                className="w-full"
              >
                Return to sender
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <h3 className="text-sm font-semibold">Manual status</h3>
              {allowed.length === 0 ? (
                <p className="text-sm text-slate-500">Terminal status.</p>
              ) : (
                <>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">Select next status</option>
                    {allowed.map((status) => (
                      <option key={status} value={status}>
                        {getLogisticsStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!nextStatus || busy}
                    onClick={() =>
                      void run(async () => {
                        await transition.mutateAsync({
                          id,
                          input: {
                            status: nextStatus as LogisticsShipmentStatus,
                            location: location || undefined,
                            notes: notes || undefined,
                          },
                        });
                        setNextStatus('');
                      })
                    }
                    className="w-full"
                  >
                    Apply transition
                  </Button>
                </>
              )}
              {error ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {error}
                </p>
              ) : null}
            </CardBody>
          </Card>
        </div>
      </div>
    </LogisticsShell>
  );
}
