'use client';

import { ADDON_SLUGS } from '@saas/constants';
import {
  useAccountingJournalEntries,
  useAccountingJournalEntry,
  useAddonAccess,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  Dialog,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import { AccountingJournalEntrySummaryDto } from '@saas/types';
import { Calculator, Eye, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AddonSubscriptionPrompt } from '../../../../components/marketplace/addon-subscription-prompt';
import {
  DATE_PRESET_OPTIONS,
  DatePreset,
  getPresetRange,
} from '../../../lib/crm-date-utils';

const SOURCE_OPTIONS = [
  { value: '', label: 'All sources' },
  { value: 'crm_invoice', label: 'CRM invoices' },
  { value: 'crm_payment', label: 'CRM payments' },
  { value: 'lease_payment', label: 'Lease payments' },
  { value: 'manual', label: 'Manual entries' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'posted', label: 'Posted' },
  { value: 'draft', label: 'Draft' },
  { value: 'voided', label: 'Voided' },
];

function sourceLabel(sourceType: string | null) {
  if (sourceType === 'crm_invoice') return 'CRM invoice';
  if (sourceType === 'crm_payment') return 'CRM payment';
  if (sourceType === 'lease_payment') return 'Lease payment';
  if (sourceType === 'payroll_run') return 'Payroll run';
  if (sourceType === 'project_expense') return 'Project expense';
  if (sourceType === 'project_income') return 'Project income';
  return 'Manual';
}

function JournalEntryDetailModal({
  entryId,
  open,
  onClose,
}: {
  entryId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const { data: entry, isLoading } = useAccountingJournalEntry(
    entryId ?? '',
    open,
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={entry?.entryNumber ?? 'Journal entry'}
      description={entry?.description}
      size="lg"
    >
      {isLoading || !entry ? (
        <p className="py-8 text-center text-sm text-slate-500">
          Loading entry…
        </p>
      ) : (
        <div className="space-y-6">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Entry date
              </dt>
              <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                {formatDisplayDate(entry.entryDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Posted
              </dt>
              <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                {formatDisplayDate(entry.postedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Source
              </dt>
              <dd className="mt-1 text-sm capitalize text-slate-900 dark:text-slate-100">
                {sourceLabel(entry.sourceType)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Status
              </dt>
              <dd className="mt-1">
                <Badge tone="green">{entry.status}</Badge>
              </dd>
            </div>
          </dl>

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-2 font-medium">Account</th>
                  <th className="px-4 py-2 text-right font-medium">Debit</th>
                  <th className="px-4 py-2 text-right font-medium">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {entry.lines.map((line) => (
                  <tr key={line.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {line.accountCode} · {line.accountName}
                      </p>
                      {line.description ? (
                        <p className="text-xs text-slate-500">
                          {line.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {Number(line.debit) > 0 ? (
                        <CurrencyDisplay value={line.debit} />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {Number(line.credit) > 0 ? (
                        <CurrencyDisplay value={line.credit} />
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {entry.sourceType && entry.sourceId ? (
            <div className="flex justify-end">
              {entry.sourceType === 'crm_invoice' ? (
                <Link href={`/dashboard/crm/invoices/${entry.sourceId}`}>
                  <Button variant="outline" size="sm">
                    View invoice
                  </Button>
                </Link>
              ) : entry.sourceType === 'crm_payment' ? (
                <Link href="/dashboard/crm/payments">
                  <Button variant="outline" size="sm">
                    View payments
                  </Button>
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </Dialog>
  );
}

export default function AccountingJournalPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [sourceType, setSourceType] = useState('');
  const [status, setStatus] = useState('');
  const [selectedEntry, setSelectedEntry] =
    useState<AccountingJournalEntrySummaryDto | null>(null);
  const limit = 20;

  const {
    hasAccess: hasAccounting,
    needsRenewal,
    isLoading: addonLoading,
  } = useAddonAccess(ADDON_SLUGS.ACCOUNTING);
  const range = useMemo(() => getPresetRange(preset), [preset]);
  const { data, isLoading } = useAccountingJournalEntries(
    {
      page,
      limit,
      search: search.trim() || undefined,
      sourceType: sourceType || undefined,
      status: status || undefined,
      ...range,
    },
    hasAccounting,
  );

  if (!addonLoading && !hasAccounting) {
    return (
      <>
        <PageHeader
          title="Journal"
          description="General ledger journal entries for your organization"
        />
        <AddonSubscriptionPrompt
          name="Accounting"
          addonSlug={ADDON_SLUGS.ACCOUNTING}
          needsRenewal={needsRenewal}
          icon={<Calculator className="h-5 w-5" />}
          description="Install the Accounting addon from the marketplace to view journal entries."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Journal"
        description="Posted double-entry transactions from CRM and manual entries"
        action={
          <Link href="/dashboard/accounting/journal/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New entry
            </Button>
          </Link>
        }
      />

      <Card className="mb-6">
        <CardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search entry number or description…"
              className="pl-9"
            />
          </div>
          <SearchableSelect
            value={preset}
            onChange={(value) => {
              setPreset(value as DatePreset);
              setPage(1);
            }}
            options={DATE_PRESET_OPTIONS}
            placeholder="Date range"
          />
          <SearchableSelect
            value={sourceType}
            onChange={(value) => {
              setSourceType(value);
              setPage(1);
            }}
            options={SOURCE_OPTIONS}
            placeholder="Source"
          />
          <SearchableSelect
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
            placeholder="Status"
          />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Entry</Th>
                <Th>Description</Th>
                <Th>Source</Th>
                <Th>Debit</Th>
                <Th>Credit</Th>
                <Th>Status</Th>
                <Th>Date</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={9} message="Loading journal entries…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow
                  colSpan={9}
                  message="No journal entries yet. Post invoices or payments from CRM, or create a manual entry."
                />
              ) : (
                data?.data.map((entry, index) => (
                  <tr key={entry.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td className="font-medium text-brand-600">
                      {entry.entryNumber}
                    </Td>
                    <Td>
                      <p className="max-w-xs truncate">{entry.description}</p>
                    </Td>
                    <Td className="capitalize">
                      {sourceLabel(entry.sourceType)}
                    </Td>
                    <Td>
                      <CurrencyDisplay value={entry.totalDebit} />
                    </Td>
                    <Td>
                      <CurrencyDisplay value={entry.totalCredit} />
                    </Td>
                    <Td>
                      <Badge
                        tone={
                          entry.status === 'posted'
                            ? 'green'
                            : entry.status === 'draft'
                              ? 'amber'
                              : entry.status === 'voided'
                                ? 'red'
                                : 'gray'
                        }
                      >
                        {entry.status}
                      </Badge>
                    </Td>
                    <Td>{formatDisplayDate(entry.entryDate)}</Td>
                    <Td>
                      <div className="flex gap-1">
                        <Link
                          href={`/dashboard/accounting/journal/${entry.id}`}
                        >
                          <Button variant="ghost" size="sm">
                            Open
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedEntry(entry)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <JournalEntryDetailModal
        entryId={selectedEntry?.id ?? null}
        open={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
      />
    </>
  );
}
