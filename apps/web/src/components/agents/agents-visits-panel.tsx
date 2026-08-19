'use client';

import {
  useCreatePropertyAgentVisit,
  usePropertyAgentVisits,
  usePropertyAgentsAll,
  usePropertyListings,
} from '@saas/hooks';
import { AGENT_VISIT_OUTCOMES } from '@saas/constants';
import {
  Button,
  EmptyRow,
  Input,
  Dialog,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
} from '@saas/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { VisitOutcomeLabel } from './agents-shared';

export function AgentsVisitsPanel() {
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    agentId: '',
    listingId: '',
    outcome: 'interested',
    visitedAt: new Date().toISOString().slice(0, 16),
    notes: '',
  });
  const limit = 20;

  const { data, isLoading } = usePropertyAgentVisits({ page, limit });
  const { data: agents } = usePropertyAgentsAll();
  const { data: listings } = usePropertyListings({ page: 1, limit: 100 });
  const createVisit = useCreatePropertyAgentVisit();

  async function handleCreate() {
    await createVisit.mutateAsync({
      agentId: form.agentId,
      listingId: form.listingId || undefined,
      outcome: form.outcome as
        | 'interested'
        | 'not_interested'
        | 'follow_up'
        | 'offer_made'
        | 'closed'
        | 'no_show',
      visitedAt: new Date(form.visitedAt).toISOString(),
      notes: form.notes || undefined,
    });
    setDialogOpen(false);
  }

  return (
    <>
      <div className="mb-4">
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Log visit
        </Button>
      </div>

      <Table>
        <thead>
          <tr>
            <SerialTh />
            <Th>Agent</Th>
            <Th>Listing</Th>
            <Th>Outcome</Th>
            <Th>Visited</Th>
            <Th>Notes</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={6} message="Loading visits…" />
          ) : !data?.data.length ? (
            <EmptyRow colSpan={6} message="No visit outcomes logged yet." />
          ) : (
            data.data.map((row, index) => (
              <tr key={row.id}>
                <SerialTd index={index} page={page} limit={limit} />
                <Td>{row.agentName}</Td>
                <Td>{row.listingTitle ?? row.propertyName ?? '—'}</Td>
                <Td>
                  <VisitOutcomeLabel outcome={row.outcome} />
                </Td>
                <Td>{new Date(row.visitedAt).toLocaleString()}</Td>
                <Td className="max-w-xs truncate">{row.notes ?? '—'}</Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Log visit outcome"
      >
        <div className="grid gap-4">
          <SearchableSelect
            label="Agent"
            value={form.agentId}
            onChange={(value) => setForm((prev) => ({ ...prev, agentId: value }))}
            options={(agents ?? []).map((agent) => ({
              value: agent.id,
              label: agent.fullName,
            }))}
          />
          <SearchableSelect
            label="Listing"
            value={form.listingId}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, listingId: value }))
            }
            options={[
              { value: '', label: 'None' },
              ...(listings?.data ?? []).map((listing) => ({
                value: listing.id,
                label: listing.title,
              })),
            ]}
          />
          <SearchableSelect
            label="Outcome"
            value={form.outcome}
            onChange={(value) => setForm((prev) => ({ ...prev, outcome: value }))}
            options={AGENT_VISIT_OUTCOMES.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
          />
          <Input
            label="Visited at"
            type="datetime-local"
            value={form.visitedAt}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, visitedAt: event.target.value }))
            }
          />
          <Textarea
            label="Notes"
            rows={3}
            value={form.notes}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, notes: event.target.value }))
            }
          />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={!form.agentId || createVisit.isPending}
          >
            Save visit
          </Button>
        </div>
      </Dialog>
    </>
  );
}
