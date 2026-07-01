'use client';

import { CRM_CONTACT_TYPES } from '@saas/constants';
import { useCrmContacts } from '@saas/hooks';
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
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatContactName } from '../../../../lib/crm-utils';

export default function CrmContactsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading } = useCrmContacts({
    page,
    limit,
    search: search || undefined,
    type: type || undefined,
  });

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All types' },
      ...CRM_CONTACT_TYPES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Contacts"
        description="People and organizations in your CRM"
        action={
          <Link href="/dashboard/crm/contacts/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New contact
            </Button>
          </Link>
        }
      />

      <Card className="mb-6">
        <CardBody>
          <form
            className="grid gap-3 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
          >
            <div className="md:col-span-2">
              <Input
                placeholder="Search contacts…"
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
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Type</Th>
                <Th>Leads</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading contacts…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={7} message="No contacts found" />
              ) : (
                data?.data.map((contact, index) => (
                  <tr key={contact.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/crm/contacts/${contact.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {formatContactName(contact.firstName, contact.lastName)}
                      </Link>
                      {contact.company ? (
                        <p className="text-xs text-slate-500">
                          {contact.company}
                        </p>
                      ) : null}
                    </Td>
                    <Td>{contact.email ?? '—'}</Td>
                    <Td>{contact.phone ?? '—'}</Td>
                    <Td>
                      <Badge tone="gray" className="capitalize">
                        {contact.type}
                      </Badge>
                    </Td>
                    <Td>{contact.leadCount}</Td>
                    <Td>
                      <Link href={`/dashboard/crm/contacts/${contact.id}`}>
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
    </>
  );
}
