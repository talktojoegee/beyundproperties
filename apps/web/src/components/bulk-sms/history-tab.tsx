'use client';

import { useBulkSmsHistory, useBulkSmsMessageDetail } from '@saas/hooks';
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
} from '@saas/ui';
import { Eye, MessageSquare, Send, Users, Wallet } from 'lucide-react';
import { useState } from 'react';

function recipientStatusTone(
  status: string,
): 'green' | 'red' | 'amber' | 'gray' {
  const s = status.toLowerCase();
  if (s.includes('success') || s.includes('sent') || s.includes('deliver'))
    return 'green';
  if (s.includes('fail') || s.includes('reject') || s.includes('error'))
    return 'red';
  if (s.includes('pend') || s.includes('queue')) return 'amber';
  return 'gray';
}

export function HistoryTab() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const historyQuery = useBulkSmsHistory();
  const detailQuery = useBulkSmsMessageDetail(selectedId);

  const rows = historyQuery.data?.items ?? [];
  const total = historyQuery.data?.total ?? 0;
  const summary = historyQuery.data?.summary ?? {
    sent: 0,
    failed: 0,
    totalCost: 0,
    totalRecipients: 0,
  };
  const detail = detailQuery.data;

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ColorStatCard
          label="Total messages"
          value={total}
          icon={<MessageSquare className="h-5 w-5" />}
          color="blue"
        />
        <ColorStatCard
          label="Sent"
          value={summary.sent}
          hint={summary.failed > 0 ? `${summary.failed} failed` : undefined}
          icon={<Send className="h-5 w-5" />}
          color="emerald"
        />
        <ColorStatCard
          label="Recipients"
          value={summary.totalRecipients}
          icon={<Users className="h-5 w-5" />}
          color="violet"
        />
        <ColorStatCard
          label="Total spent"
          value={formatCurrency(summary.totalCost)}
          icon={<Wallet className="h-5 w-5" />}
          color="amber"
        />
      </div>

      <Card>
        <CardHeader title={`Sent Messages — ${total} total`} />
        <CardBody className="overflow-x-auto p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Sender ID</Th>
                <Th>Message</Th>
                <Th>Recipients</Th>
                <Th>Pages</Th>
                <Th>Cost</Th>
                <Th>Status</Th>
                <Th>Sent at</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {historyQuery.isLoading && (
                <EmptyRow colSpan={9} message="Loading…" />
              )}
              {!historyQuery.isLoading && rows.length === 0 && (
                <EmptyRow colSpan={9} message="No messages sent yet." />
              )}
              {rows.map((m, i) => (
                <tr
                  key={m.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <SerialTd index={i} />
                  <Td className="font-medium text-rose-700">
                    {m.senderIdLabel}
                  </Td>
                  <Td className="max-w-xs truncate text-slate-600">
                    {m.message}
                  </Td>
                  <Td>{m.recipientCount}</Td>
                  <Td>{m.pages}</Td>
                  <Td>{formatCurrency(m.cost)}</Td>
                  <Td>
                    <Badge tone={m.status === 'SENT' ? 'green' : 'red'}>
                      {m.status}
                    </Badge>
                  </Td>
                  <Td>{formatDisplayDateTime(m.sentAt ?? m.createdAt)}</Td>
                  <Td className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedId(m.id)}
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </Button>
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
        title="Message details"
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
                label="Total cost"
                value={formatCurrency(detail.cost)}
                icon={<MessageSquare className="h-4 w-4" />}
                color="amber"
                dense
              />
              <ColorStatCard
                label="Status"
                value={detail.status}
                icon={<MessageSquare className="h-4 w-4" />}
                color={detail.status === 'SENT' ? 'emerald' : 'rose'}
                dense
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sender ID
                </p>
                <p className="mt-1 font-semibold text-rose-700">
                  {detail.senderIdLabel}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Sent at
                </p>
                <p className="mt-1">
                  {formatDisplayDateTime(detail.sentAt ?? detail.createdAt)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                Message
              </p>
              <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/60">
                {detail.message}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">Recipients</p>
              <Table>
                <thead>
                  <tr>
                    <SerialTh />
                    <Th>Phone number</Th>
                    <Th>Status</Th>
                    <Th>Detail</Th>
                  </tr>
                </thead>
                <tbody>
                  {detail.recipients.map((r, i) => (
                    <tr key={`${r.phone}-${i}`}>
                      <SerialTd index={i} />
                      <Td className="font-mono text-sm">{r.phone}</Td>
                      <Td>
                        <Badge tone={recipientStatusTone(r.status)}>
                          {r.status}
                        </Badge>
                      </Td>
                      <Td className="text-slate-500">{r.detail ?? '—'}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
