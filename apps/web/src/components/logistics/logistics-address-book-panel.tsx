'use client';

import {
  useCreateLogisticsContact,
  useLogisticsContacts,
  useUpdateLogisticsContact,
} from '@saas/hooks';
import type { LogisticsContactDto } from '@saas/types';
import { Button, Card, CardBody, Input, Select } from '@saas/ui';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

const ROLE_OPTIONS = [
  { value: 'both', label: 'Sender & recipient' },
  { value: 'sender', label: 'Sender' },
  { value: 'recipient', label: 'Recipient' },
] as const;

type ContactRole = (typeof ROLE_OPTIONS)[number]['value'];

const ROLE_LABELS: Record<ContactRole, string> = {
  both: 'Both',
  sender: 'Sender',
  recipient: 'Recipient',
};

const emptyForm = {
  role: 'both' as ContactRole,
  name: '',
  phone: '',
  email: '',
  addressLine1: '',
  landmark: '',
  city: '',
  state: '',
  lga: '',
  notes: '',
};

export function LogisticsAddressBookPanel() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'' | ContactRole>('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useLogisticsContacts({
    page,
    limit: 20,
    search: search || undefined,
    role: roleFilter || undefined,
  });
  const createContact = useCreateLogisticsContact();
  const updateContact = useUpdateLogisticsContact();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setError(null);
  }

  function startEdit(contact: LogisticsContactDto) {
    setEditingId(contact.id);
    setShowForm(true);
    setForm({
      role: (contact.role as ContactRole) || 'both',
      name: contact.name,
      phone: contact.phone,
      email: contact.email ?? '',
      addressLine1: contact.addressLine1,
      landmark: contact.landmark ?? '',
      city: contact.city ?? '',
      state: contact.state ?? '',
      lga: contact.lga ?? '',
      notes: contact.notes ?? '',
    });
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const payload = {
      role: form.role,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      addressLine1: form.addressLine1.trim(),
      landmark: form.landmark.trim() || undefined,
      city: form.city.trim() || undefined,
      state: form.state.trim() || undefined,
      lga: form.lga.trim() || undefined,
      notes: form.notes.trim() || undefined,
      country: 'NG' as const,
    };
    try {
      if (editingId) {
        await updateContact.mutateAsync({ id: editingId, input: payload });
      } else {
        await createContact.mutateAsync(payload);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save contact');
    }
  }

  const rows = data?.data ?? [];

  return (
    <LogisticsShell
      title="Address book"
      description="Save senders and receivers once, then reuse them when creating shipments."
      action={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/logistics/shipments/new"
            className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Create shipment
          </Link>
          <Button
            type="button"
            onClick={() => {
              if (showForm && !editingId) {
                resetForm();
              } else {
                setEditingId(null);
                setForm(emptyForm);
                setShowForm(true);
                setError(null);
              }
            }}
          >
            {showForm && !editingId ? 'Close form' : 'Add contact'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {showForm ? (
          <Card>
            <CardBody>
              <form
                className="grid gap-3 sm:grid-cols-2"
                onSubmit={(e) => void onSubmit(e)}
              >
                <h3 className="sm:col-span-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {editingId ? 'Edit contact' : 'New contact'}
                </h3>
                <Select
                  label="Role"
                  value={form.role}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      role: e.target.value as ContactRole,
                    }))
                  }
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
                <Input
                  required
                  label="Full name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
                <Input
                  required
                  label="Phone"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                />
                <Input
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                />
                <Input
                  required
                  label="Address"
                  className="sm:col-span-2"
                  value={form.addressLine1}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      addressLine1: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Landmark"
                  value={form.landmark}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, landmark: e.target.value }))
                  }
                />
                <Input
                  label="City"
                  value={form.city}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, city: e.target.value }))
                  }
                />
                <Input
                  label="State"
                  value={form.state}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, state: e.target.value }))
                  }
                />
                <Input
                  label="LGA"
                  value={form.lga}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, lga: e.target.value }))
                  }
                />
                <Input
                  label="Notes"
                  className="sm:col-span-2"
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                />
                {error ? (
                  <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
                ) : null}
                <div className="sm:col-span-2 flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    disabled={
                      createContact.isPending || updateContact.isPending
                    }
                  >
                    {createContact.isPending || updateContact.isPending
                      ? 'Saving…'
                      : editingId
                        ? 'Update contact'
                        : 'Save contact'}
                  </Button>
                  {editingId ? (
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardBody>
          </Card>
        ) : null}

        <Card className="overflow-hidden">
          <div className="flex flex-wrap gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <Input
              label="Search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name, phone, email, city…"
              className="max-w-sm"
            />
            <Select
              label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as '' | ContactRole);
                setPage(1);
              }}
              className="max-w-[12rem]"
            >
              <option value="">All roles</option>
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="overflow-x-auto">
            {isLoading ? (
              <p className="px-4 py-8 text-sm text-slate-500">
                Loading contacts…
              </p>
            ) : (
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Last used</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No contacts yet. Add one here, or tick “Save to address
                        book” when creating a shipment.
                      </td>
                    </tr>
                  ) : (
                    rows.map((contact, index) => (
                      <tr
                        key={contact.id}
                        className="border-t border-slate-100 dark:border-slate-800"
                      >
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {(page - 1) * 20 + index + 1}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/dashboard/logistics/address-book/${contact.id}`}
                            className="font-medium text-brand-600 hover:underline"
                          >
                            {contact.name}
                          </Link>
                          {contact.email ? (
                            <p className="text-xs text-slate-500">
                              {contact.email}
                            </p>
                          ) : null}
                          <p className="text-xs text-slate-500">
                            {contact.addressLine1}
                          </p>
                        </td>
                        <td className="px-4 py-3">{contact.phone}</td>
                        <td className="px-4 py-3">
                          {ROLE_LABELS[contact.role as ContactRole] ??
                            contact.role}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {[contact.city, contact.state, contact.lga]
                            .filter(Boolean)
                            .join(', ') || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {contact.lastUsedAt
                            ? new Date(contact.lastUsedAt).toLocaleString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Link
                              href={`/dashboard/logistics/address-book/${contact.id}`}
                              className="inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                            >
                              View
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => startEdit(contact)}
                            >
                              Edit
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
          {data?.meta ? (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500">
                Page {data.meta.page} of {data.meta.totalPages} ·{' '}
                {data.meta.total} total
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= data.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      </div>
    </LogisticsShell>
  );
}
