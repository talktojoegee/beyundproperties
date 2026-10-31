'use client';

import { isReadableAddonEntitlement } from '@saas/constants';
import {
  downloadTenantAuditTrailExport,
  useInstalledAddons,
  useTenantAuditTrail,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DatePicker,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { FileSpreadsheet, FileText, Filter, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TenantAuditTrailPanel() {
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [addon, setAddon] = useState('');
  const [action, setAction] = useState('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);

  const { data: installedAddons } = useInstalledAddons();

  const addonOptions = useMemo(() => {
    const activeAddons = (installedAddons ?? [])
      .filter((item) => isReadableAddonEntitlement(item))
      .sort((left, right) => left.addonName.localeCompare(right.addonName));

    return [
      { value: '', label: 'All addons' },
      ...activeAddons.map((item) => ({
        value: item.addonSlug,
        label: item.addonName,
      })),
    ];
  }, [installedAddons]);

  const filters = useMemo(
    () => ({
      addonSlug: addon || undefined,
      action: action || undefined,
      search: search || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }),
    [addon, action, search, dateFrom, dateTo],
  );

  const { data, isLoading, isFetching } = useTenantAuditTrail({
    page,
    limit,
    ...filters,
  });

  useEffect(() => {
    if (!addon) {
      return;
    }
    if (!addonOptions.some((option) => option.value === addon)) {
      setAddon('');
      setPage(1);
    }
  }, [addon, addonOptions]);

  function resetFilters() {
    setAddon('');
    setAction('');
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  }

  async function handleExport(format: 'pdf' | 'xlsx') {
    setExporting(format);
    try {
      await downloadTenantAuditTrailExport({ format, ...filters });
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Filters"
          description="Narrow activity by addon, action, date range, or keyword"
        />
        <CardBody className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="audit-addon">Addon</Label>
              <SearchableSelect
                options={addonOptions}
                value={addon}
                onChange={(value) => {
                  setAddon(value);
                  setPage(1);
                }}
                placeholder="All addons"
                searchPlaceholder="Search addons..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="audit-action">Action</Label>
              <Input
                id="audit-action"
                value={action}
                onChange={(event) => {
                  setAction(event.target.value);
                  setPage(1);
                }}
                placeholder="e.g. approved, updated"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="audit-date-from">From</Label>
              <DatePicker
                id="audit-date-from"
                value={dateFrom}
                max={dateTo || undefined}
                placeholder="Start date"
                onChange={(value) => {
                  setDateFrom(value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="audit-date-to">To</Label>
              <DatePicker
                id="audit-date-to"
                value={dateTo}
                min={dateFrom || undefined}
                placeholder="End date"
                onChange={(value) => {
                  setDateTo(value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="audit-search">Search</Label>
            <Input
              id="audit-search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search summary, actor, entity, or action"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset filters
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting !== null}
              onClick={() => void handleExport('pdf')}
            >
              <FileText className="mr-2 h-4 w-4" />
              {exporting === 'pdf' ? 'Exporting PDF…' : 'Export PDF'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting !== null}
              onClick={() => void handleExport('xlsx')}
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              {exporting === 'xlsx' ? 'Exporting Excel…' : 'Export Excel'}
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Activity log"
          description="Audit trail across your workspace modules"
          action={
            isFetching ? (
              <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                <Filter className="h-3.5 w-3.5" />
                Updating…
              </span>
            ) : null
          }
        />
        <CardBody className="space-y-4">
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading audit trail…</p>
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <SerialTh />
                    <Th>Date</Th>
                    <Th>Addon</Th>
                    <Th>Action</Th>
                    <Th>Summary</Th>
                    <Th>Entity</Th>
                    <Th>Actor</Th>
                  </tr>
                </thead>
                <tbody>
                  {!data?.data.length ? (
                    <EmptyRow
                      colSpan={7}
                      message="No audit entries match your filters."
                    />
                  ) : (
                    data.data.map((entry, index) => (
                      <tr key={entry.id}>
                        <SerialTd page={page} pageSize={limit} index={index} />
                        <Td className="whitespace-nowrap">
                          {formatTimestamp(entry.createdAt)}
                        </Td>
                        <Td>
                          <Badge tone="gray">{entry.module}</Badge>
                        </Td>
                        <Td>
                          <Badge tone="blue">{entry.action}</Badge>
                        </Td>
                        <Td className="max-w-md">{entry.summary}</Td>
                        <Td>{entry.entityLabel ?? '—'}</Td>
                        <Td>
                          {entry.actorName ?? entry.actorEmail ?? '—'}
                          {entry.actorName && entry.actorEmail ? (
                            <div className="text-xs text-slate-500">
                              {entry.actorEmail}
                            </div>
                          ) : null}
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>

              {data ? (
                <Pagination
                  page={page}
                  totalPages={data.meta.totalPages}
                  total={data.meta.total}
                  pageSize={limit}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
