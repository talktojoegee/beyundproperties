'use client';

import { Button, Dialog, Input, Table, Td, Th } from '@saas/ui';
import { AlertCircle, CheckCircle2, Download, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ZodSchema } from 'zod';
import { buildCsv, downloadCsv, mapCsvRows, parseCsv } from '../../lib/csv-import';

export type BulkImportReviewRow<T> = {
  id: string;
  data: T;
  included: boolean;
  errors: string[];
};

export function BulkImportWizard<T extends Record<string, unknown>>({
  open,
  onClose,
  title,
  description,
  templateFilename,
  columns,
  exampleRow,
  rowSchema,
  onImport,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  templateFilename: string;
  columns: readonly string[];
  exampleRow: readonly string[];
  rowSchema: ZodSchema<T>;
  onImport: (rows: T[]) => Promise<{ created: number; failed: Array<{ index: number; errors: string[] }> }>;
  busy?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'upload' | 'review' | 'result'>('upload');
  const [rows, setRows] = useState<BulkImportReviewRow<T>[]>([]);
  const [importResult, setImportResult] = useState<{
    created: number;
    failed: Array<{ index: number; errors: string[] }>;
  } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const validCount = useMemo(
    () => rows.filter((row) => row.included && row.errors.length === 0).length,
    [rows],
  );

  function reset() {
    setStep('upload');
    setRows([]);
    setImportResult(null);
    setParseError(null);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleDownloadTemplate() {
    downloadCsv(templateFilename, buildCsv([...columns], [exampleRow.map(String)]));
  }

  function validateRow(data: Record<string, string>): BulkImportReviewRow<T> {
    const normalized = Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        key,
        value.trim() === '' ? undefined : value.trim(),
      ]),
    ) as Record<string, unknown>;

    const parsed = rowSchema.safeParse(normalized);
    return {
      id: crypto.randomUUID(),
      data: (parsed.success ? parsed.data : normalized) as T,
      included: true,
      errors: parsed.success
        ? []
        : parsed.error.issues.map((issue) => issue.message),
    };
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setParseError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const parsed = parseCsv(text);
        const mapped = mapCsvRows(columns, parsed);
        if (!mapped.length) {
          setParseError('The file has no data rows. Add at least one row below the header.');
          return;
        }
        setRows(mapped.map((row) => validateRow(row)));
        setStep('review');
      } catch {
        setParseError('Could not read the CSV file. Check the format and try again.');
      }
    };
    reader.readAsText(file);
  }

  function updateCell(rowId: string, key: string, value: string) {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== rowId) {
          return row;
        }
        const nextData = { ...row.data, [key]: value } as Record<string, string>;
        return validateRow(nextData);
      }),
    );
  }

  async function handleImport() {
    const payload = rows
      .filter((row) => row.included && row.errors.length === 0)
      .map((row) => row.data);

    if (!payload.length) {
      return;
    }

    const result = await onImport(payload);
    setImportResult(result);
    setStep('result');
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={title}
      description={description}
      size="xl"
    >
      {step === 'upload' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-900/40">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Download the template, fill in your data, then upload the CSV. You
              will review and fix rows before anything is saved.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={handleDownloadTemplate}
            >
              <Download className="mr-2 h-4 w-4" />
              Download template
            </Button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center transition hover:border-brand-400 hover:bg-brand-50/40 dark:border-slate-600 dark:hover:border-brand-500/50">
            <Upload className="h-8 w-8 text-slate-400" />
            <span className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              Choose CSV file
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Columns: {columns.join(', ')}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {parseError ? (
            <p className="text-sm text-red-600">{parseError}</p>
          ) : null}
        </div>
      ) : null}

      {step === 'review' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {rows.length} row{rows.length === 1 ? '' : 's'} loaded · {validCount}{' '}
              ready to import
            </p>
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              Upload another file
            </Button>
          </div>

          <div className="max-h-[50vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <Table>
              <thead>
                <tr>
                  <Th>Include</Th>
                  {columns.map((column) => (
                    <Th key={column}>{column}</Th>
                  ))}
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id}>
                    <Td>
                      <input
                        type="checkbox"
                        checked={row.included}
                        onChange={(event) =>
                          setRows((current) =>
                            current.map((item) =>
                              item.id === row.id
                                ? { ...item, included: event.target.checked }
                                : item,
                            ),
                          )
                        }
                      />
                    </Td>
                    {columns.map((column) => (
                      <Td key={column}>
                        <Input
                          value={String(row.data[column as keyof T] ?? '')}
                          onChange={(event) =>
                            updateCell(row.id, column, event.target.value)
                          }
                          className="min-w-[8rem]"
                        />
                      </Td>
                    ))}
                    <Td>
                      {row.errors.length ? (
                        <span className="inline-flex items-start gap-1 text-xs text-red-600">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          {row.errors.join('; ')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ready
                        </span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="button"
              loading={busy}
              disabled={validCount === 0}
              onClick={handleImport}
            >
              Import {validCount} record{validCount === 1 ? '' : 's'}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 'result' && importResult ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            Successfully imported {importResult.created} record
            {importResult.created === 1 ? '' : 's'}.
          </div>
          {importResult.failed.length ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              {importResult.failed.length} row
              {importResult.failed.length === 1 ? '' : 's'} could not be imported.
            </div>
          ) : null}
          <div className="flex justify-end">
            <Button type="button" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
