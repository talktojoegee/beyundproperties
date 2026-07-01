'use client';

import {
  useAccountingJournalEntry,
  usePostAccountingJournalEntry,
  useUpdateAccountingJournalEntry,
  useVoidAccountingJournalEntry,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  Dialog,
  EmptyRow,
  Input,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
  showAlert,
} from '@saas/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AccountingAddonGate } from '../../../../../components/accounting/accounting-addon-gate';
import {
  JournalEntryForm,
  JournalLineDraft,
  createEmptyJournalLines,
  journalLinesToPayload,
} from '../../../../../components/accounting/journal-entry-form';

function statusTone(status: string): 'green' | 'amber' | 'red' | 'gray' {
  if (status === 'posted') return 'green';
  if (status === 'draft') return 'amber';
  if (status === 'voided') return 'red';
  return 'gray';
}

export default function JournalEntryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: entry, isLoading } = useAccountingJournalEntry(id, true);
  const updateEntry = useUpdateAccountingJournalEntry();
  const postEntry = usePostAccountingJournalEntry();
  const voidEntry = useVoidAccountingJournalEntry();

  const [entryDate, setEntryDate] = useState('');
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<JournalLineDraft[]>(
    createEmptyJournalLines(),
  );
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');

  const isDraft = entry?.status === 'draft';
  const isPosted = entry?.status === 'posted';

  useEffect(() => {
    if (!entry || !isDraft) return;
    setEntryDate(entry.entryDate);
    setDescription(entry.description);
    setLines(
      entry.lines.map((line) => ({
        key: line.id,
        accountId: line.accountId,
        description: line.description ?? '',
        debit: line.debit,
        credit: line.credit,
      })),
    );
  }, [entry, isDraft]);

  async function handleUpdate() {
    try {
      await updateEntry.mutateAsync({
        id,
        entryDate,
        description: description.trim(),
        lines: journalLinesToPayload(lines),
      });
      showAlert({ type: 'success', message: 'Draft updated.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Unable to update entry',
      });
    }
  }

  async function handlePost() {
    try {
      await postEntry.mutateAsync(id);
      showAlert({ type: 'success', message: 'Journal entry posted.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Unable to post entry',
      });
    }
  }

  async function handleVoid() {
    try {
      await voidEntry.mutateAsync({ id, reason: voidReason.trim() });
      setVoidOpen(false);
      showAlert({ type: 'success', message: 'Journal entry voided.' });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Unable to void entry',
      });
    }
  }

  return (
    <AccountingAddonGate
      title={entry?.entryNumber ?? 'Journal entry'}
      description={entry?.description ?? 'Journal entry details'}
      action={
        <Link href="/dashboard/accounting/journal">
          <Button variant="outline" size="sm">
            Back to journal
          </Button>
        </Link>
      }
    >
      {isLoading || !entry ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Loading entry…</p>
          </CardBody>
        </Card>
      ) : (
        <>
          <Card className="mb-6">
            <CardBody className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone={statusTone(entry.status)}>{entry.status}</Badge>
                <span className="text-sm text-slate-500">
                  Date: {formatDisplayDate(entry.entryDate)}
                </span>
                {entry.postedAt ? (
                  <span className="text-sm text-slate-500">
                    Posted: {formatDisplayDate(entry.postedAt.slice(0, 10))}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {isDraft ? (
                  <>
                    <Button
                      variant="outline"
                      disabled={updateEntry.isPending}
                      onClick={() => void handleUpdate()}
                    >
                      Save draft
                    </Button>
                    <Button
                      disabled={postEntry.isPending}
                      onClick={() => void handlePost()}
                    >
                      Post entry
                    </Button>
                  </>
                ) : null}
                {isPosted ? (
                  <Button variant="outline" onClick={() => setVoidOpen(true)}>
                    Void entry
                  </Button>
                ) : null}
              </div>
            </CardBody>
          </Card>

          {isDraft ? (
            <Card>
              <CardBody>
                <JournalEntryForm
                  entryDate={entryDate}
                  description={description}
                  lines={lines}
                  onEntryDateChange={setEntryDate}
                  onDescriptionChange={setDescription}
                  onLinesChange={setLines}
                  disabled={updateEntry.isPending || postEntry.isPending}
                />
              </CardBody>
            </Card>
          ) : (
            <Card>
              <CardBody className="p-0">
                <Table>
                  <thead>
                    <tr>
                      <SerialTh />
                      <Th>Account</Th>
                      <Th>Description</Th>
                      <Th>Debit</Th>
                      <Th>Credit</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {entry.lines.length === 0 ? (
                      <EmptyRow colSpan={5} message="No lines." />
                    ) : (
                      entry.lines.map((line, index) => (
                        <tr key={line.id}>
                          <SerialTd index={index} />
                          <Td>
                            <div className="font-mono text-sm">
                              {line.accountCode}
                            </div>
                            <div className="text-xs text-slate-500">
                              {line.accountName}
                            </div>
                          </Td>
                          <Td>{line.description ?? '—'}</Td>
                          <Td>
                            <CurrencyDisplay amount={line.debit} />
                          </Td>
                          <Td>
                            <CurrencyDisplay amount={line.credit} />
                          </Td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </CardBody>
            </Card>
          )}

          {entry.voidReason ? (
            <Card className="mt-6">
              <CardBody>
                <p className="text-sm text-rose-600">
                  Voided: {entry.voidReason}
                </p>
              </CardBody>
            </Card>
          ) : null}
        </>
      )}

      <Dialog
        open={voidOpen}
        onClose={() => setVoidOpen(false)}
        title="Void journal entry"
        description="This marks the entry as voided. It will remain in the audit trail."
      >
        <div className="space-y-4">
          <Input
            value={voidReason}
            onChange={(event) => setVoidReason(event.target.value)}
            placeholder="Reason for voiding"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setVoidOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!voidReason.trim() || voidEntry.isPending}
              onClick={() => void handleVoid()}
            >
              Void entry
            </Button>
          </div>
        </div>
      </Dialog>
    </AccountingAddonGate>
  );
}
