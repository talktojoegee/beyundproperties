'use client';

import {
  useBulkSmsCancelSchedule,
  useBulkSmsScheduleDetail,
  useBulkSmsSchedules,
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
  EmptyRow,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatCurrency,
  formatDisplayDateTime,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  CalendarClock,
  CheckCircle,
  Clock,
  Eye,
  MessageSquare,
  Repeat,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { SMS_WEEKDAYS } from '../../lib/sms-utils';

const STATUS_TONES: Record<
  string,
  'amber' | 'green' | 'red' | 'gray' | 'blue'
> = {
  ACTIVE: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'gray',
  FAILED: 'red',
};

export function ScheduledTab() {
  const { data: authorization } = usePermissions();
  const canSend = authorization?.permissions.includes('bulk-sms:send') ?? true;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const schedulesQuery = useBulkSmsSchedules();
  const detailQuery = useBulkSmsScheduleDetail(selectedId);
  const cancel = useBulkSmsCancelSchedule();

  const rows = schedulesQuery.data?.items ?? [];
  const total = schedulesQuery.data?.total ?? 0;
  const summary = schedulesQuery.data?.summary ?? {
    active: 0,
    recurring: 0,
    once: 0,
    completed: 0,
  };
  const detail = detailQuery.data;

  async function handleCancel(id: string) {
    if (!confirm('Cancel this scheduled SMS?')) return;
    try {
      await cancel.mutateAsync(id);
      notifyTransactionSuccess('Schedule cancelled');
      setSelectedId(null);
    } catch (error) {
      notifyTransactionError(
        'Cancel failed',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ColorStatCard
          label="Total scheduled"
          value={total}
          icon={<CalendarClock className="h-5 w-5" />}
          color="blue"
        />
        <ColorStatCard
          label="Active"
          value={summary.active}
          icon={<Clock className="h-5 w-5" />}
          color="violet"
        />
        <ColorStatCard
          label="Recurring"
          value={summary.recurring}
          hint={`${summary.once} one-time`}
          icon={<Repeat className="h-5 w-5" />}
          color="amber"
        />
        <ColorStatCard
          label="Completed"
          value={summary.completed}
          icon={<CheckCircle className="h-5 w-5" />}
          color="emerald"
        />
      </div>

      <Card>
        <CardHeader
          title={`Scheduled SMS — ${total} total`}
          description="One-time and recurring messages waiting to send"
        />
        <CardBody className="overflow-x-auto p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Sender ID</Th>
                <Th>Message</Th>
                <Th>Schedule</Th>
                <Th>Next run</Th>
                <Th>Runs</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {schedulesQuery.isLoading && (
                <EmptyRow colSpan={8} message="Loading…" />
              )}
              {!schedulesQuery.isLoading && rows.length === 0 && (
                <EmptyRow colSpan={8} message="No scheduled messages yet." />
              )}
              {rows.map((s, i) => (
                <tr
                  key={s.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <SerialTd index={i} />
                  <Td className="font-semibold text-rose-700">{s.senderId}</Td>
                  <Td className="max-w-xs truncate text-slate-600">
                    {s.message}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1.5 text-sm">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{s.recurrenceLabel}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      From {formatDisplayDateTime(s.scheduledAt)}
                    </p>
                    {s.lastRunError && (
                      <p className="mt-1 text-xs text-rose-600">
                        {s.lastRunError}
                      </p>
                    )}
                  </Td>
                  <Td>{formatDisplayDateTime(s.nextRunAt)}</Td>
                  <Td>{s.runCount}</Td>
                  <Td>
                    <Badge tone={STATUS_TONES[s.status] ?? 'gray'}>
                      {s.status}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedId(s.id)}
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Button>
                      {canSend && s.status === 'ACTIVE' && (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={
                            cancel.isPending && cancel.variables === s.id
                          }
                          onClick={() => void handleCancel(s.id)}
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </Button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <Dialog
        open={!!selectedId}
        onClose={() => setSelectedId(null)}
        title="Schedule details"
        size="xl"
      >
        {detailQuery.isLoading && (
          <p className="text-sm text-slate-500">Loading…</p>
        )}
        {detail && (
          <div className="space-y-5 overflow-y-auto p-1">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <ColorStatCard
                label="Recipients"
                value={detail.recipientCount}
                icon={<MessageSquare className="h-4 w-4" />}
                color="blue"
                dense
              />
              <ColorStatCard
                label="Pages"
                value={detail.pages}
                icon={<MessageSquare className="h-4 w-4" />}
                color="emerald"
                dense
              />
              <ColorStatCard
                label="Est. cost / run"
                value={formatCurrency(detail.estimatedCost)}
                icon={<Wallet className="h-4 w-4" />}
                color="amber"
                dense
              />
              <ColorStatCard
                label="Status"
                value={detail.status}
                icon={<CalendarClock className="h-4 w-4" />}
                color={
                  detail.status === 'ACTIVE'
                    ? 'violet'
                    : detail.status === 'COMPLETED'
                      ? 'emerald'
                      : detail.status === 'FAILED'
                        ? 'rose'
                        : 'blue'
                }
                dense
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sender ID
                </p>
                <p className="mt-1 font-semibold text-rose-700">
                  {detail.senderId}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Recurrence
                </p>
                <p className="mt-1">{detail.recurrenceLabel}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Scheduled from
                </p>
                <p className="mt-1">
                  {formatDisplayDateTime(detail.scheduledAt)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Next run
                </p>
                <p className="mt-1">
                  {formatDisplayDateTime(detail.nextRunAt)}
                </p>
              </div>
              {detail.recurrence === 'WEEKLY' &&
                detail.recurrenceDays.length > 0 && (
                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Repeat days
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {detail.recurrenceDays
                        .slice()
                        .sort((a, b) => a - b)
                        .map((d) => (
                          <Badge key={d} tone="blue">
                            {SMS_WEEKDAYS.find((w) => w.value === d)?.label ??
                              d}
                          </Badge>
                        ))}
                    </div>
                  </div>
                )}
            </div>

            {detail.lastRunError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                Last run error: {detail.lastRunError}
              </div>
            )}

            {detail.phoneGroups.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detail.phoneGroups.map((g) => (
                  <Badge key={g.id} tone="gray">
                    {g.name}
                  </Badge>
                ))}
              </div>
            )}

            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                Message
              </p>
              <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/60">
                {detail.message}
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                Recipients
              </p>
              <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-800/60">
                {detail.phoneNumbersResolved || '—'}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">
                Past runs ({detail.runs.length})
              </p>
              {detail.runs.length === 0 ? (
                <p className="text-sm text-slate-500">No runs yet.</p>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <SerialTh />
                      <Th>Recipients</Th>
                      <Th>Pages</Th>
                      <Th>Cost</Th>
                      <Th>Status</Th>
                      <Th>Sent at</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.runs.map((run, i) => (
                      <tr key={run.id}>
                        <SerialTd index={i} />
                        <Td>{run.recipientCount}</Td>
                        <Td>{run.pages}</Td>
                        <Td>{formatCurrency(run.cost)}</Td>
                        <Td>
                          <Badge tone={run.status === 'SENT' ? 'green' : 'red'}>
                            {run.status}
                          </Badge>
                        </Td>
                        <Td>
                          {formatDisplayDateTime(run.sentAt ?? run.createdAt)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </div>

            {canSend && detail.status === 'ACTIVE' && (
              <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                <Button
                  variant="outline"
                  loading={cancel.isPending}
                  onClick={() => void handleCancel(detail.id)}
                >
                  <XCircle className="h-4 w-4" /> Cancel schedule
                </Button>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
