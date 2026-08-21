'use client';

import {
  useBulkSmsPhoneGroups,
  useCreateBulkSmsPhoneGroup,
  useDeleteBulkSmsPhoneGroup,
  usePermissions,
  useUpdateBulkSmsPhoneGroup,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Input,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
  formatDisplayDate,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { Pencil, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';

export function PhoneGroupsTab() {
  const { data: authorization } = usePermissions();
  const canManage =
    authorization?.permissions.includes('bulk-sms:manage') ?? true;

  const [editing, setEditing] = useState<{
    id: string;
    name: string;
    phoneNumbers: string;
  } | null>(null);
  const [form, setForm] = useState({ name: '', phoneNumbers: '' });

  const groupsQuery = useBulkSmsPhoneGroups();
  const createGroup = useCreateBulkSmsPhoneGroup();
  const updateGroup = useUpdateBulkSmsPhoneGroup();
  const deleteGroup = useDeleteBulkSmsPhoneGroup();

  const rows = groupsQuery.data ?? [];
  const saving = createGroup.isPending || updateGroup.isPending;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      if (editing) {
        await updateGroup.mutateAsync({ id: editing.id, ...form });
        notifyTransactionSuccess('Group updated');
      } else {
        await createGroup.mutateAsync(form);
        notifyTransactionSuccess('Group created');
      }
      setForm({ name: '', phoneNumbers: '' });
      setEditing(null);
    } catch (error) {
      notifyTransactionError(
        'Could not save group',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this group?')) return;
    try {
      await deleteGroup.mutateAsync(id);
      notifyTransactionSuccess('Group deleted');
    } catch (error) {
      notifyTransactionError(
        'Could not delete',
        error instanceof Error ? error.message : undefined,
      );
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {canManage && (
        <Card>
          <CardHeader
            title={editing ? 'Edit Phone Group' : 'Create Phone Group'}
          />
          <CardBody>
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <Input
                label="Group Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. All tenants"
                required
              />
              <Textarea
                label="Phone Numbers"
                value={form.phoneNumbers}
                onChange={(e) =>
                  setForm({ ...form, phoneNumbers: e.target.value })
                }
                rows={5}
                placeholder="Enter numbers separated by comma"
                required
              />
              <div className="flex gap-2">
                {editing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditing(null);
                      setForm({ name: '', phoneNumbers: '' });
                    }}
                  >
                    Cancel
                  </Button>
                )}
                <Button type="submit" loading={saving} className="flex-1">
                  {editing ? 'Update Group' : 'Create Group'}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      <Card className={canManage ? 'lg:col-span-2' : 'lg:col-span-3'}>
        <CardHeader title={`Manage Phone Groups — ${rows.length} group(s)`} />
        <CardBody className="overflow-x-auto p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Group Name</Th>
                <Th>Contacts</Th>
                <Th>Created</Th>
                {canManage && <Th />}
              </tr>
            </thead>
            <tbody>
              {groupsQuery.isLoading && (
                <EmptyRow colSpan={5} message="Loading…" />
              )}
              {!groupsQuery.isLoading && rows.length === 0 && (
                <EmptyRow colSpan={5} message="No phone groups yet." />
              )}
              {rows.map((g, i) => (
                <tr key={g.id}>
                  <SerialTd index={i} />
                  <Td className="font-medium">{g.name}</Td>
                  <Td>{g.contactCount}</Td>
                  <Td>{formatDisplayDate(g.createdAt)}</Td>
                  {canManage && (
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing({
                              id: g.id,
                              name: g.name,
                              phoneNumbers: g.phoneNumbers,
                            });
                            setForm({
                              name: g.name,
                              phoneNumbers: g.phoneNumbers,
                            });
                          }}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(g.id)}
                          className="rounded p-1.5 text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </Td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
