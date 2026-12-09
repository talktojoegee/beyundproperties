'use client';

import {
  useCrmLead,
  useCrmPipelineStages,
  useDeleteCrmLead,
  useMoveCrmLeadStage,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CurrencyDisplay,
  SearchableSelect,
} from '@saas/ui';
import { Mail, Smartphone, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CrmActivityLog } from '../../../../../components/crm/crm-activity-log';
import {
  getLeadSourceLabel,
  getStageBadgeTone,
} from '../../../../../lib/crm-utils';
import { propertyHref } from '../../../../../lib/property-utils';

export default function CrmLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [messageChannel, setMessageChannel] = useState<'email' | 'sms' | null>(
    null,
  );

  const { data: lead, isLoading } = useCrmLead(params.id);
  const { data: stages } = useCrmPipelineStages();
  const moveStage = useMoveCrmLeadStage();
  const deleteLead = useDeleteCrmLead();

  const stageOptions = useMemo(
    () =>
      (stages ?? []).map((stage) => ({
        value: stage.id,
        label: stage.label,
      })),
    [stages],
  );

  async function handleStageChange(stageId: string) {
    if (!lead) return;
    setError(null);
    try {
      await moveStage.mutateAsync({
        id: lead.id,
        input: { pipelineStageId: stageId },
      });
    } catch (stageError) {
      setError(
        stageError instanceof ApiError
          ? stageError.message
          : 'Failed to update stage',
      );
    }
  }

  async function handleDelete() {
    if (!lead || !window.confirm('Delete this lead?')) return;
    await deleteLead.mutateAsync(lead.id);
    router.push('/dashboard/crm/leads');
  }

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading lead…</p>;
  }

  if (!lead) {
    return <p className="text-sm text-red-600">Lead not found</p>;
  }

  return (
    <>
      <PageHeader
        title={lead.title}
        description={lead.contactName ?? 'Lead details'}
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!lead.email}
              title={lead.email ? `Email ${lead.email}` : 'No email on file'}
              onClick={() => setMessageChannel('email')}
            >
              <Mail className="mr-2 h-4 w-4" />
              Email
            </Button>
            <Button
              variant="outline"
              disabled={!lead.phone}
              title={lead.phone ? `SMS ${lead.phone}` : 'No phone on file'}
              onClick={() => setMessageChannel('sms')}
            >
              <Smartphone className="mr-2 h-4 w-4" />
              SMS
            </Button>
            <Link href={`/dashboard/crm/invoices/new?leadId=${lead.id}`}>
              <Button>Create invoice</Button>
            </Link>
            <Button variant="outline" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        }
      />

      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      <div className="grid gap-6">
        <Card>
          <CardHeader title="Lead information" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">Stage</p>
              <div className="mt-1 flex items-center gap-2">
                <Badge tone={getStageBadgeTone(lead.pipelineStageColor)}>
                  {lead.pipelineStageLabel}
                </Badge>
              </div>
              <div className="mt-3 max-w-xs">
                <SearchableSelect
                  value={lead.pipelineStageId}
                  onChange={handleStageChange}
                  options={stageOptions}
                />
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-500">Source</p>
              <p className="mt-1 font-medium">
                {getLeadSourceLabel(lead.source)}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Value</p>
              <p className="mt-1 font-medium">
                {lead.value ? <CurrencyDisplay value={lead.value} /> : '—'}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Property</p>
              <p className="mt-1 font-medium">
                {lead.propertyId ? (
                  <Link
                    href={propertyHref({ id: lead.propertyId })}
                    className="text-brand-600 hover:text-brand-700"
                  >
                    {lead.propertyName}
                  </Link>
                ) : (
                  '—'
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Email</p>
              <p className="mt-1 font-medium">{lead.email ?? '—'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Phone</p>
              <p className="mt-1 font-medium">{lead.phone ?? '—'}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-sm text-slate-500">Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                {lead.notes ?? '—'}
              </p>
            </div>
          </CardBody>
        </Card>

        <CrmActivityLog
          leadId={lead.id}
          contactId={lead.contactId ?? undefined}
          recipientName={
            lead.contactName ||
            [lead.firstName, lead.lastName].filter(Boolean).join(' ').trim() ||
            lead.title
          }
          email={lead.email}
          phone={lead.phone}
          messageChannel={messageChannel}
          onMessageChannelChange={setMessageChannel}
        />
      </div>
    </>
  );
}
