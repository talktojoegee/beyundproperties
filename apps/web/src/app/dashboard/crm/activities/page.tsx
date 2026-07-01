'use client';

import { CRM_ACTIVITY_TYPES } from '@saas/constants';
import { useCrmActivities } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { getActivityTypeLabel } from '../../../../lib/crm-utils';

export default function CrmActivitiesPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [linkedTo, setLinkedTo] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const limit = 20;

  const { data, isLoading } = useCrmActivities({
    page,
    limit,
    search: search || undefined,
    type: type || undefined,
    linkedTo: linkedTo ? (linkedTo as 'lead' | 'contact') : undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All types' },
      ...CRM_ACTIVITY_TYPES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const linkedToOptions = useMemo(
    () => [
      { value: '', label: 'All links' },
      { value: 'lead', label: 'Leads only' },
      { value: 'contact', label: 'Contacts only' },
    ],
    [],
  );

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setType('');
    setLinkedTo('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  }

  const hasFilters = Boolean(search || type || linkedTo || dateFrom || dateTo);

  return (
    <>
      <PageHeader
        title="Activities"
        description="Every call, email, and note — your team's complete interaction history"
      />

      <Card className="mb-6">
        <CardBody>
          <form
            className="grid gap-3 lg:grid-cols-6"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
          >
            <div className="lg:col-span-2">
              <Input
                placeholder="Search subject or details…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
            <SearchableSelect
              value={type}
              onChange={(value) => {
                setType(value);
                setPage(1);
              }}
              options={typeOptions}
            />
            <SearchableSelect
              value={linkedTo}
              onChange={(value) => {
                setLinkedTo(value);
                setPage(1);
              }}
              options={linkedToOptions}
            />
            <Input
              type="date"
              value={dateFrom}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
              aria-label="From date"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
              aria-label="To date"
            />
            <div className="flex gap-2 lg:col-span-6">
              <Button type="submit">Apply</Button>
              {hasFilters ? (
                <Button type="button" variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table striped>
            <thead>
              <tr>
                <SerialTh />
                <Th>Subject</Th>
                <Th>Type</Th>
                <Th>Logged by</Th>
                <Th>Linked to</Th>
                <Th>Date</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={6} message="Loading activities…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow
                  colSpan={6}
                  message="No activities match your filters"
                />
              ) : (
                data?.data.map((activity, index) => (
                  <tr key={activity.id}>
                    <SerialTd page={page} pageSize={limit} index={index} />
                    <Td>
                      <p className="font-medium">{activity.subject}</p>
                      {activity.body ? (
                        <p className="line-clamp-1 text-sm text-slate-500">
                          {activity.body}
                        </p>
                      ) : null}
                      {activity.dueAt ? (
                        <p className="mt-1 text-xs text-slate-400">
                          Due {new Date(activity.dueAt).toLocaleString()}
                        </p>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge tone="gray">
                        {getActivityTypeLabel(activity.type)}
                      </Badge>
                    </Td>
                    <Td>
                      <p className="font-medium">
                        {activity.createdByName ?? 'Unknown'}
                      </p>
                      {activity.createdByEmail ? (
                        <p className="text-xs text-slate-500">
                          {activity.createdByEmail}
                        </p>
                      ) : null}
                    </Td>
                    <Td>
                      {activity.leadId ? (
                        <Link
                          href={`/dashboard/crm/leads/${activity.leadId}`}
                          className="text-brand-600 hover:text-brand-700"
                        >
                          {activity.leadTitle ?? 'Lead'}
                        </Link>
                      ) : activity.contactId ? (
                        <Link
                          href={`/dashboard/crm/contacts/${activity.contactId}`}
                          className="text-brand-600 hover:text-brand-700"
                        >
                          {activity.contactName ?? 'Contact'}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td>
                      <p>{new Date(activity.createdAt).toLocaleString()}</p>
                      {activity.completedAt ? (
                        <p className="text-xs text-emerald-600">
                          Completed{' '}
                          {new Date(activity.completedAt).toLocaleString()}
                        </p>
                      ) : null}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            {data.meta.total} activit{data.meta.total === 1 ? 'y' : 'ies'}
          </p>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </>
  );
}
