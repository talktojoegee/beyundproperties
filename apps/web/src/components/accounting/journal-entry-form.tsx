'use client';

import { useAccountingAccounts } from '@saas/hooks';
import {
  Button,
  CurrencyDisplay,
  DatePicker,
  Input,
  SearchableSelect,
  Textarea,
} from '@saas/ui';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';

export type JournalLineDraft = {
  key: string;
  accountId: string;
  description: string;
  debit: string;
  credit: string;
};

type JournalEntryFormProps = {
  entryDate: string;
  description: string;
  lines: JournalLineDraft[];
  onEntryDateChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onLinesChange: (lines: JournalLineDraft[]) => void;
  disabled?: boolean;
};

function newLine(): JournalLineDraft {
  return {
    key: crypto.randomUUID(),
    accountId: '',
    description: '',
    debit: '',
    credit: '',
  };
}

export function createEmptyJournalLines(count = 2): JournalLineDraft[] {
  return Array.from({ length: count }, () => newLine());
}

export function JournalEntryForm({
  entryDate,
  description,
  lines,
  onEntryDateChange,
  onDescriptionChange,
  onLinesChange,
  disabled,
}: JournalEntryFormProps) {
  const { data: accounts = [] } = useAccountingAccounts(false, true);

  const accountOptions = useMemo(
    () =>
      accounts.map((account) => ({
        value: account.id,
        label: `${account.code} — ${account.name}`,
      })),
    [accounts],
  );

  const totals = useMemo(() => {
    const debit = lines.reduce(
      (sum, line) => sum + (Number(line.debit) || 0),
      0,
    );
    const credit = lines.reduce(
      (sum, line) => sum + (Number(line.credit) || 0),
      0,
    );
    return { debit, credit, balanced: Math.abs(debit - credit) < 0.005 };
  }, [lines]);

  function updateLine(key: string, patch: Partial<JournalLineDraft>) {
    onLinesChange(
      lines.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Entry date
          </label>
          <DatePicker
            value={entryDate}
            onChange={onEntryDateChange}
            disabled={disabled}
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>
          <Textarea
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            placeholder="What is this journal entry for?"
            rows={2}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Lines
          </h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onLinesChange([...lines, newLine()])}
          >
            <Plus className="h-4 w-4" />
            Add line
          </Button>
        </div>

        <div className="space-y-3">
          {lines.map((line) => (
            <div
              key={line.key}
              className="grid gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 md:grid-cols-12"
            >
              <div className="md:col-span-4">
                <SearchableSelect
                  value={line.accountId}
                  onChange={(value) =>
                    updateLine(line.key, { accountId: value })
                  }
                  options={accountOptions}
                  placeholder="Select account"
                  disabled={disabled}
                />
              </div>
              <div className="md:col-span-3">
                <Input
                  value={line.description}
                  onChange={(event) =>
                    updateLine(line.key, { description: event.target.value })
                  }
                  placeholder="Line description"
                  disabled={disabled}
                />
              </div>
              <div className="md:col-span-2">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={line.debit}
                  onChange={(event) =>
                    updateLine(line.key, {
                      debit: event.target.value,
                      credit: event.target.value ? '' : line.credit,
                    })
                  }
                  placeholder="Debit"
                  disabled={disabled}
                />
              </div>
              <div className="md:col-span-2">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={line.credit}
                  onChange={(event) =>
                    updateLine(line.key, {
                      credit: event.target.value,
                      debit: event.target.value ? '' : line.debit,
                    })
                  }
                  placeholder="Credit"
                  disabled={disabled}
                />
              </div>
              <div className="flex items-center justify-end md:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled || lines.length <= 2}
                  onClick={() =>
                    onLinesChange(lines.filter((item) => item.key !== line.key))
                  }
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-4 rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-900/50">
          <span>
            Total debit: <CurrencyDisplay amount={totals.debit.toFixed(2)} />
          </span>
          <span>
            Total credit: <CurrencyDisplay amount={totals.credit.toFixed(2)} />
          </span>
          <span
            className={
              totals.balanced
                ? 'font-medium text-emerald-600'
                : 'font-medium text-rose-600'
            }
          >
            {totals.balanced ? 'Balanced' : 'Out of balance'}
          </span>
        </div>
      </div>
    </div>
  );
}

export function journalLinesToPayload(lines: JournalLineDraft[]) {
  return lines
    .filter((line) => line.accountId)
    .map((line) => ({
      accountId: line.accountId,
      description: line.description.trim() || undefined,
      debit: Number(line.debit) || 0,
      credit: Number(line.credit) || 0,
    }));
}
