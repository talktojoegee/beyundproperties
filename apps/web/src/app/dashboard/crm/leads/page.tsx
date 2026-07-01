'use client';

import { CRM_LEAD_SOURCES } from '@saas/constants';
import { useCrmLeads, useCrmPipelineStages } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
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
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  getLeadSourceLabel,
  getStageBadgeTone,
} from '../../../../lib/crm-utils';

export default function CrmLeadsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [stageId, setStageId] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data: stages } = useCrmPipelineStages();
  const { data, isLoading } = useCrmLeads({
    page,
    limit,
    search: search || undefined,
    stageId: stageId || undefined,
    source: source || undefined,
  });

  const stageOptions = useMemo(
    () => [
      { value: '', label: 'All stages' },
      ...(stages ?? []).map((stage) => ({
        value: stage.id,
        label: stage.label,
      })),
    ],
    [stages],
  );

  const sourceOptions = useMemo(
    () => [
      { value: '', label: 'All sources' },
      ...CRM_LEAD_SOURCES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Manage leads"
        description="Your pipeline of opportunities — filter, search, and close deals"
        action={
          <Link href="/dashboard/crm/leads/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New lead
            </Button>
          </Link>
        }
      />

      <Card className="mb-6">
        <CardBody>
          <form
            className="grid gap-3 md:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
          >
            <div className="md:col-span-2">
              <Input
                placeholder="Search leads…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
            <SearchableSelect
              value={stageId}
              onChange={(value) => {
                setStageId(value);
                setPage(1);
              }}
              options={stageOptions}
            />
            <SearchableSelect
              value={source}
              onChange={(value) => {
                setSource(value);
                setPage(1);
              }}
              options={sourceOptions}
            />
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table striped>
            <thead>
              <tr>
                <SerialTh />
                <Th>Lead</Th>
                <Th>Contact</Th>
                <Th>Stage</Th>
                <Th>Source</Th>
                <Th>Value</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading leads…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={7} message="No leads found" />
              ) : (
                data?.data.map((lead, index) => (
                  <tr key={lead.id}>
                    <SerialTd page={page} pageSize={limit} index={index} />
                    <Td>
                      <Link
                        href={`/dashboard/crm/leads/${lead.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {lead.title}
                      </Link>
                      {lead.propertyName ? (
                        <p className="text-xs text-slate-500">
                          {lead.propertyName}
                        </p>
                      ) : null}
                    </Td>
                    <Td>{lead.contactName ?? '—'}</Td>
                    <Td>
                      <Badge tone={getStageBadgeTone(lead.pipelineStageColor)}>
                        {lead.pipelineStageLabel}
                      </Badge>
                    </Td>
                    <Td>{getLeadSourceLabel(lead.source)}</Td>
                    <Td>
                      {lead.value ? (
                        <CurrencyDisplay value={lead.value} />
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td>
                      <Link href={`/dashboard/crm/leads/${lead.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>

          {data?.meta ? (
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              pageSize={limit}
              onPageChange={setPage}
            />
          ) : null}
        </CardBody>
      </Card>
    </>
  );
}
