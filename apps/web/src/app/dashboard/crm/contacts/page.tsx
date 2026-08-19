'use client';

import {
  CRM_CONTACT_IMPORT_COLUMNS,
  CRM_CONTACT_IMPORT_EXAMPLE,
  CRM_CONTACT_TYPES,
} from '@saas/constants';
import { useBulkImportCrmContacts, useCrmContactStatsDisplay, useCrmContacts } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Button,
  Card,
  CardBody,
  ColorStatCard,
  Input,
  Pagination,
  SearchableSelect,
} from '@saas/ui';
import { bulkImportCrmContactRowSchema } from '@saas/validation';
import { Building2, Plus, Target, Upload, UserCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CrmContactsTable } from '../../../../components/crm/crm-contacts-table';
import { BulkImportWizard } from '../../../../components/shared/bulk-import-wizard';

export default function CrmContactsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [importOpen, setImportOpen] = useState(false);
  const limit = 20;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data: stats, isLoading: statsLoading } = useCrmContactStatsDisplay();
  const { data, isLoading } = useCrmContacts({
    page,
    limit,
    search: search || undefined,
    type: type || undefined,
  });
  const bulkImport = useBulkImportCrmContacts();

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
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="mr-2 h-4 w-4" />
              Bulk upload
            </Button>
            <Link href="/dashboard/crm/contacts/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New contact
              </Button>
            </Link>
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Total contacts"
          value={
            statsLoading
              ? '—'
              : (stats?.totalContacts ?? data?.meta.total ?? 0)
          }
          hint={`${stats?.withCompany ?? 0} with company`}
          color="brand"
          icon={<Users className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Clients"
          value={statsLoading ? '—' : (stats?.clientCount ?? 0)}
          hint={`${stats?.leadCount ?? 0} leads · ${stats?.vendorCount ?? 0} vendors`}
          color="blue"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Linked to leads"
          value={statsLoading ? '—' : (stats?.withLeads ?? 0)}
          hint="Contacts with at least one lead"
          color="emerald"
          icon={<Target className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Organizations"
          value={statsLoading ? '—' : (stats?.withCompany ?? 0)}
          hint={`${stats?.otherCount ?? 0} other types`}
          color="violet"
          icon={<Building2 className="h-5 w-5" />}
        />
      </div>

      <Card className="mb-6">
        <CardBody>
          <div className="grid gap-3 md:grid-cols-3">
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
          </div>
        </CardBody>
      </Card>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading contacts…</p>
        </div>
      ) : (data?.data.length ?? 0) === 0 ? (
        <Card>
          <CardBody className="py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">No contacts found</p>
          </CardBody>
        </Card>
      ) : (
        <CrmContactsTable
          contacts={data?.data ?? []}
          page={page}
          limit={limit}
        />
      )}

      {data?.meta ? (
        <div className="mt-6">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            pageSize={limit}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      <BulkImportWizard
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk upload contacts"
        description="Upload a CSV, review each row, then import only the records you approve."
        templateFilename="contacts-import-template.csv"
        columns={CRM_CONTACT_IMPORT_COLUMNS}
        exampleRow={CRM_CONTACT_IMPORT_EXAMPLE}
        rowSchema={bulkImportCrmContactRowSchema}
        busy={bulkImport.isPending}
        onImport={async (rows) =>
          bulkImport.mutateAsync({
            rows: rows.map((row) => ({
              ...row,
              email: row.email || undefined,
            })),
          })
        }
      />
    </>
  );
}
