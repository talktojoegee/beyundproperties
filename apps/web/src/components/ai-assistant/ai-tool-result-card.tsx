'use client';

import { Sparkles } from 'lucide-react';

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function humanizeToolName(toolName: string): string {
  return toolName
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function GenericBody({ data }: { data: Record<string, unknown> }) {
  if (data.error) {
    return (
      <p className="text-sm text-rose-600 dark:text-rose-300">
        {String(data.error)}
      </p>
    );
  }

  const title = asString(data.title);
  const status = asString(data.status);

  return (
    <div className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
      {title ? (
        <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
      ) : null}
      {status ? (
        <p className="capitalize text-slate-500">Status: {status}</p>
      ) : null}
      {!title && !status ? (
        <p className="text-slate-500">Action completed successfully.</p>
      ) : null}
    </div>
  );
}

export function AiToolResultCard({
  toolName,
  data,
}: {
  toolName: string;
  data: Record<string, unknown>;
}) {
  const payload = asRecord(data) ?? {};

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-100/80 bg-gradient-to-br from-brand-50/70 via-white to-slate-50 shadow-sm dark:border-brand-900/40 dark:from-brand-950/25 dark:via-slate-900 dark:to-slate-950/40">
      <div className="flex items-center gap-3 border-b border-brand-100/70 bg-brand-50/50 px-4 py-3 dark:border-brand-900/30 dark:bg-brand-950/20">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-600/20">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {humanizeToolName(toolName)}
          </p>
          <p className="text-xs text-slate-500">Tool result</p>
        </div>
      </div>
      <div className="p-4">
        <GenericBody data={payload} />
      </div>
    </div>
  );
}
