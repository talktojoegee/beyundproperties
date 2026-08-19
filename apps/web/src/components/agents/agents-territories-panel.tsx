'use client';

import {
  useCreatePropertyAgentTerritory,
  usePropertyAgentTerritories,
  usePropertyAgentsAll,
  usePropertyEstatesAll,
} from '@saas/hooks';
import {
  Badge,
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

export function AgentsTerritoriesPanel() {
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    agentId: '',
    name: '',
    estateId: '',
    description: '',
  });
  const limit = 20;

  const { data, isLoading } = usePropertyAgentTerritories({ page, limit });
  const { data: agents } = usePropertyAgentsAll();
  const { data: estates } = usePropertyEstatesAll();
  const createTerritory = useCreatePropertyAgentTerritory();

  async function handleCreate() {
    await createTerritory.mutateAsync({
      agentId: form.agentId,
      name: form.name.trim(),
      estateId: form.estateId || null,
      description: form.description.trim() || undefined,
    });
    setDialogOpen(false);
    setForm({ agentId: '', name: '', estateId: '', description: '' });
  }

  return (
    <>
      <div className="mb-4">
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add territory
        </Button>
      </div>

      <Table>
        <thead>
          <tr>
            <SerialTh />
            <Th>Territory</Th>
            <Th>Agent</Th>
            <Th>Estate</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <EmptyRow colSpan={5} message="Loading territories…" />
          ) : !data?.data.length ? (
            <EmptyRow colSpan={5} message="No territories defined yet." />
          ) : (
            data.data.map((row, index) => (
              <tr key={row.id}>
                <SerialTd index={index} page={page} limit={limit} />
                <Td>
                  <div className="font-medium">{row.name}</div>
                  {row.description ? (
                    <div className="text-xs text-slate-500">{row.description}</div>
                  ) : null}
                </Td>
                <Td>{row.agentName}</Td>
                <Td>{row.estateName ?? '—'}</Td>
                <Td>
                  <Badge tone={row.isActive ? 'emerald' : 'slate'}>
                    {row.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </Td>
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
        title="Add territory"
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
          <Input
            label="Territory name"
            value={form.name}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, name: event.target.value }))
            }
          />
          <SearchableSelect
            label="Estate (optional)"
            value={form.estateId}
            onChange={(value) =>
              setForm((prev) => ({ ...prev, estateId: value }))
            }
            options={[
              { value: '', label: 'None' },
              ...(estates ?? []).map((estate) => ({
                value: estate.id,
                label: estate.name,
              })),
            ]}
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, description: event.target.value }))
            }
          />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={
              !form.agentId || !form.name.trim() || createTerritory.isPending
            }
          >
            Save territory
          </Button>
        </div>
      </Dialog>
    </>
  );
}
