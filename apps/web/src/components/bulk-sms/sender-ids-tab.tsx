'use client';

import {
  useBulkSmsSenderIds,
  useCreateBulkSmsSenderId,
  usePermissions,
  useRefreshBulkSmsSenderId,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Input,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
  formatDisplayDate,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { Check, RefreshCw } from 'lucide-react';
import { FormEvent, useState } from 'react';

const STATUS_TONES: Record<string, 'amber' | 'green' | 'red' | 'gray'> = {
  PENDING: 'amber',
  APPROVED: 'green',
  REJECTED: 'red',
};

export function SenderIdsTab() {
  const { data: authorization } = usePermissions();
  const canManage =
    authorization?.permissions.includes('bulk-sms:manage') ?? true;

  const [form, setForm] = useState({ senderId: '', purpose: '' });
  const listQuery = useBulkSmsSenderIds();
  const createSender = useCreateBulkSmsSenderId();
  const refresh = useRefreshBulkSmsSenderId();
  const rows = listQuery.data ?? [];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await createSender.mutateAsync(form);
      notifyTransactionSuccess('Sender ID submitted for approval');
      setForm({ senderId: '', purpose: '' });
    } catch (error) {
      notifyTransactionError(
        'Could not submit',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function handleRefresh(id: string) {
    try {
      await refresh.mutateAsync(id);
      notifyTransactionSuccess('Status refreshed');
    } catch (error) {
      notifyTransactionError(
        'Refresh failed',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {canManage && (
        <Card>
          <CardHeader title="Register Sender ID" />
          <CardBody>
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <Input
                label="Sender ID"
                value={form.senderId}
                onChange={(e) => setForm({ ...form, senderId: e.target.value })}
                placeholder="Max 11 chars e.g. PROPCO"
                maxLength={11}
                required
              />
              <p className="-mt-2 text-xs text-slate-500">
                Alphabetic, max 11 characters
              </p>
              <Textarea
                label="Purpose"
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                placeholder="Explain the purpose of this sender ID"
                required
              />
              <Button
                type="submit"
                loading={createSender.isPending}
                className="w-full"
              >
                Submit for Approval
              </Button>
            </form>
          </CardBody>
        </Card>
      )}

      <Card className={canManage ? 'lg:col-span-2' : 'lg:col-span-3'}>
        <CardHeader title={`Your Sender IDs — ${rows.length}`} />
        <CardBody className="overflow-x-auto p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Sender ID</Th>
                <Th>Purpose</Th>
                <Th>Status</Th>
                <Th>Created</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {listQuery.isLoading && (
                <EmptyRow colSpan={6} message="Loading…" />
              )}
              {!listQuery.isLoading && rows.length === 0 && (
                <EmptyRow colSpan={6} message="No sender IDs registered yet." />
              )}
              {rows.map((s, i) => (
                <tr key={s.id}>
                  <SerialTd index={i} />
                  <Td className="font-semibold text-rose-700">{s.senderId}</Td>
                  <Td className="max-w-xs truncate text-slate-500">
                    {s.purpose}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONES[s.status] ?? 'gray'}>
                      {s.status}
                    </Badge>
                  </Td>
                  <Td>{formatDisplayDate(s.createdAt)}</Td>
                  <Td className="text-right">
                    {canManage && s.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => void handleRefresh(s.id)}
                        className="rounded p-1.5 text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40"
                        title="Refresh status"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                    )}
                    {s.status === 'APPROVED' && (
                      <span className="inline-flex rounded p-1.5 text-emerald-500">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
