'use client';

import {
  useCreateCrmActivity,
  useCrmActivities,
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
  EmptyRow,
  Input,
  Label,
  SearchableSelect,
  Table,
  Td,
  Th,
  Textarea,
} from '@saas/ui';
import {
  CreateCrmActivityInput,
  createCrmActivitySchema,
} from '@saas/validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  getActivityTypeLabel,
  getLeadSourceLabel,
  getStageBadgeTone,
} from '../../../../../lib/crm-utils';

export default function CrmLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const { data: lead, isLoading } = useCrmLead(params.id);
  const { data: stages } = useCrmPipelineStages();
  const { data: activities } = useCrmActivities({
    leadId: params.id,
    limit: 20,
  });
  const moveStage = useMoveCrmLeadStage();
  const deleteLead = useDeleteCrmLead();
  const createActivity = useCreateCrmActivity();

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<CreateCrmActivityInput>({
    resolver: zodResolver(createCrmActivitySchema),
    defaultValues: {
      type: 'note',
      leadId: params.id,
    },
  });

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

  async function onAddActivity(values: CreateCrmActivityInput) {
    setError(null);
    try {
      await createActivity.mutateAsync({
        ...values,
        leadId: params.id,
      });
      reset({ type: 'note', leadId: params.id, subject: '', body: '' });
    } catch (activityError) {
      setError(
        activityError instanceof ApiError
          ? activityError.message
          : 'Failed to add activity',
      );
    }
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

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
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
                    href={`/dashboard/properties/${lead.propertyId}`}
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

        <Card>
          <CardHeader title="Add activity" />
          <CardBody>
            <form className="space-y-3" onSubmit={handleSubmit(onAddActivity)}>
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" {...register('subject')} />
              </div>
              <div>
                <Label htmlFor="body">Details</Label>
                <Textarea id="body" rows={4} {...register('body')} />
              </div>
              {error ? <p className="text-sm text-red-600">{error}</p> : null}
              <Button
                type="submit"
                disabled={isSubmitting || createActivity.isPending}
              >
                Add note
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Activity timeline" />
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
    </>
  );
}
