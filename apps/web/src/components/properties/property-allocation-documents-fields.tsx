'use client';

import { PROPERTY_OWNERSHIP_DOCUMENT_OPTIONS } from '@saas/constants';
import { Button, Label, SearchableSelect } from '@saas/ui';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';

export type AllocationDocumentRow = {
  id: string;
  documentType: string;
  file: File | null;
};

export function createEmptyDocumentRow(): AllocationDocumentRow {
  return {
    id: crypto.randomUUID(),
    documentType: '',
    file: null,
  };
}

export function PropertyAllocationDocumentsFields({
  rows,
  onChange,
  disabled,
  documentOptions,
  hideHeader,
  hideEmptyPlaceholder,
  emptyPlaceholder = 'No supporting documents added yet.',
  accept = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx',
}: {
  rows: AllocationDocumentRow[];
  onChange: (rows: AllocationDocumentRow[]) => void;
  disabled?: boolean;
  documentOptions?: Array<{ value: string; label: string }>;
  hideHeader?: boolean;
  hideEmptyPlaceholder?: boolean;
  emptyPlaceholder?: string;
  accept?: string;
}) {
  const options =
    documentOptions ??
    PROPERTY_OWNERSHIP_DOCUMENT_OPTIONS.map((item) => ({
      value: item.value,
      label: `${item.group} — ${item.label}`,
    }));

  const usedTypes = useMemo(
    () => new Set(rows.map((row) => row.documentType).filter(Boolean)),
    [rows],
  );

  function updateRow(id: string, patch: Partial<AllocationDocumentRow>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function removeRow(id: string) {
    onChange(rows.filter((row) => row.id !== id));
  }

  return (
    <div className="space-y-3">
      {!hideHeader ? (
        <div>
          <Label>Supporting document(s)</Label>
          <p className="mt-1 text-xs text-slate-500">
            Choose a document type and upload the corresponding file. Add as many
            as needed for this allocation.
          </p>
        </div>
      ) : null}

      {rows.length === 0 ? (
        hideEmptyPlaceholder ? null : (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700">
            {emptyPlaceholder}
          </div>
        )
      ) : (
        rows.map((row, index) => (
          <div
            key={row.id}
            className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/40 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
          >
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-500">
                Document {index + 1}
              </Label>
              <SearchableSelect
                options={options.filter(
                  (option) =>
                    option.value === row.documentType ||
                    !usedTypes.has(option.value),
                )}
                value={row.documentType}
                onChange={(value) =>
                  updateRow(row.id, { documentType: value })
                }
                placeholder="Select document type"
                disabled={disabled}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-500">File</Label>
              <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">
                  {row.file?.name ?? 'Choose file…'}
                </span>
                <input
                  type="file"
                  className="hidden"
                  disabled={disabled}
                  accept={accept}
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    updateRow(row.id, { file });
                  }}
                />
              </label>
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-rose-600"
                disabled={disabled}
                onClick={() => removeRow(row.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => onChange([...rows, createEmptyDocumentRow()])}
      >
        <Plus className="h-4 w-4" />
        Add supporting document
      </Button>
    </div>
  );
}
