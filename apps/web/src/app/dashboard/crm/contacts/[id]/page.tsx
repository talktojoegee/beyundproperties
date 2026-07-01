'use client';

import {
  useCrmActivities,
  useCrmContact,
  useCrmLeads,
  useDeleteCrmContact,
  useUpdateCrmContact,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Input,
  Label,
  Table,
  Td,
  Th,
  Textarea,
} from '@saas/ui';
import { UpdateCrmContactInput } from '@saas/validation';
import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  formatContactName,
  getActivityTypeLabel,
} from '../../../../../lib/crm-utils';

export default function CrmContactDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<UpdateCrmContactInput>({});

  const { data: contact, isLoading } = useCrmContact(params.id);
  const { data: leads } = useCrmLeads({ limit: 10 }, Boolean(contact));
  const { data: activities } = useCrmActivities({
    contactId: params.id,
    limit: 10,
  });
  const updateContact = useUpdateCrmContact();
  const deleteContact = useDeleteCrmContact();

  useEffect(() => {
    if (contact) {
      setForm({
        firstName: contact.firstName,
        lastName: contact.lastName,
        email: contact.email ?? '',
        phone: contact.phone ?? '',
        company: contact.company ?? '',
        notes: contact.notes ?? '',
        type: contact.type as UpdateCrmContactInput['type'],
      });
    }
  }, [contact]);

  async function handleSave() {
    if (!contact) return;
    setError(null);
    try {
      await updateContact.mutateAsync({
        id: contact.id,
        input: form,
      });
    } catch (saveError) {
      setError(
        saveError instanceof ApiError
          ? saveError.message
          : 'Failed to update contact',
      );
    }
  }

  async function handleDelete() {
    if (!contact || !window.confirm('Delete this contact?')) return;
    await deleteContact.mutateAsync(contact.id);
    router.push('/dashboard/crm/contacts');
  }

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading contact…</p>;
  }

  if (!contact) {
    return <p className="text-sm text-red-600">Contact not found</p>;
  }

  const relatedLeads =
    leads?.data.filter((lead) => lead.contactId === contact.id) ?? [];

  return (
    <>
      <PageHeader
        title={formatContactName(contact.firstName, contact.lastName)}
        description={contact.company ?? 'Contact details'}
        action={
          <Button variant="outline" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Contact information" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                value={form.firstName ?? ''}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    firstName: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                value={form.lastName ?? ''}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    lastName: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                value={form.email ?? ''}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={form.phone ?? ''}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                value={form.company ?? ''}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    company: event.target.value,
                  }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={4}
                value={form.notes ?? ''}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
              />
            </div>
            {error ? (
              <p className="sm:col-span-2 text-sm text-red-600">{error}</p>
            ) : null}
            <div className="sm:col-span-2">
              <Button onClick={handleSave} disabled={updateContact.isPending}>
                Save changes
              </Button>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Summary" />
          <CardBody className="space-y-3 text-sm">
            <div>
              <p className="text-slate-500">Type</p>
              <Badge tone="gray" className="mt-1 capitalize">
                {contact.type}
              </Badge>
            </div>
            <div>
              <p className="text-slate-500">Leads</p>
              <p className="mt-1 font-medium">{contact.leadCount}</p>
            </div>
            <div>
              <p className="text-slate-500">Created</p>
              <p className="mt-1 font-medium">
                {new Date(contact.createdAt).toLocaleDateString()}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Related leads" />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Lead</Th>
                <Th>Stage</Th>
              </tr>
            </thead>
            <tbody>
              {relatedLeads.length === 0 ? (
                <EmptyRow colSpan={2} message="No related leads" />
              ) : (
                relatedLeads.map((lead) => (
                  <tr key={lead.id}>
                    <Td>
                      <Link
                        href={`/dashboard/crm/leads/${lead.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {lead.title}
                      </Link>
                    </Td>
                    <Td>{lead.pipelineStageLabel}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Recent activity" />
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Subject</Th>
                <Th>Type</Th>
                <Th>Logged by</Th>
                <Th>Date</Th>
              </tr>
            </thead>
            <tbody>
              {(activities?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={4} message="No activities yet" />
              ) : (
                activities?.data.map((activity) => (
                  <tr key={activity.id}>
                    <Td>
                      <p className="font-medium">{activity.subject}</p>
                      {activity.body ? (
                        <p className="text-sm text-slate-500">
                          {activity.body}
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
                    </Td>
                    <Td>{new Date(activity.createdAt).toLocaleString()}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </>
  );
}
