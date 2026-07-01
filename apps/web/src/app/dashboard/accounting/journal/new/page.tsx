'use client';

import { useCreateAccountingJournalEntry } from '@saas/hooks';
import { Button, Card, CardBody, showAlert } from '@saas/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AccountingAddonGate } from '../../../../../components/accounting/accounting-addon-gate';
import {
  JournalEntryForm,
  createEmptyJournalLines,
  journalLinesToPayload,
} from '../../../../../components/accounting/journal-entry-form';

export default function NewJournalEntryPage() {
  const router = useRouter();
  const createEntry = useCreateAccountingJournalEntry();
  const [entryDate, setEntryDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState(createEmptyJournalLines());

  async function handleSave(status: 'draft' | 'posted') {
    if (!description.trim()) {
      showAlert({ type: 'error', message: 'Description is required.' });
      return;
    }

    const payloadLines = journalLinesToPayload(lines);
    if (payloadLines.length < 2) {
      showAlert({ type: 'error', message: 'Add at least two lines.' });
      return;
    }

    try {
      const entry = await createEntry.mutateAsync({
        entryDate,
        description: description.trim(),
        lines: payloadLines,
        status,
      });
      showAlert({
        type: 'success',
        message:
          status === 'posted'
            ? 'Journal entry posted to the ledger.'
            : 'Draft journal entry saved.',
      });
      router.push(`/dashboard/accounting/journal/${entry.id}`);
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to save journal entry',
      });
    }
  }

  return (
    <AccountingAddonGate
      title="New journal entry"
      description="Create a manual double-entry journal entry"
      action={
        <Link href="/dashboard/accounting/journal">
          <Button variant="outline" size="sm">
            Back to journal
          </Button>
        </Link>
      }
    >
      <Card>
        <CardBody>
          <JournalEntryForm
            entryDate={entryDate}
            description={description}
            lines={lines}
            onEntryDateChange={setEntryDate}
            onDescriptionChange={setDescription}
            onLinesChange={setLines}
            disabled={createEntry.isPending}
          />

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              disabled={createEntry.isPending}
              onClick={() => void handleSave('draft')}
            >
              Save draft
            </Button>
            <Button
              disabled={createEntry.isPending}
              onClick={() => void handleSave('posted')}
            >
              Save & post
            </Button>
          </div>
        </CardBody>
      </Card>
    </AccountingAddonGate>
  );
}
