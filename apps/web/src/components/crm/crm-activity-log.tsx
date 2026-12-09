'use client';

import { CRM_LOG_ACTIVITY_TYPES } from '@saas/constants';
import { useCreateCrmActivity, useCrmActivities } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { CreateCrmActivityInput } from '@saas/validation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  Textarea,
  cn,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  CheckSquare,
  FileText,
  Mail,
  MessageSquare,
  Phone,
  Smartphone,
  StickyNote,
  Video,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useMemo, useState } from 'react';
import {
  getActivityTypeAccent,
  getActivityTypeLabel,
} from '../../lib/crm-utils';
import { CrmMessageDialog } from './crm-message-dialog';

const ACTIVITY_ICONS = {
  note: StickyNote,
  call: Phone,
  email: Mail,
  meeting: Video,
  task: CheckSquare,
  sms: Smartphone,
} as const;

export function CrmActivityIcon({ type }: { type: string }) {
  const Icon =
    ACTIVITY_ICONS[type as keyof typeof ACTIVITY_ICONS] ?? MessageSquare;
  const accent = getActivityTypeAccent(type);
  return (
    <div
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm',
        accent.bg,
      )}
    >
      <Icon className={cn('h-4 w-4', accent.iconColor)} />
    </div>
  );
}

const TYPE_OPTIONS = CRM_LOG_ACTIVITY_TYPES.map((item) => ({
  value: item.value,
  label: item.label,
}));

export function CrmActivityLog({
  contactId,
  leadId,
  recipientName,
  email,
  phone,
  messageChannel,
  onMessageChannelChange,
}: {
  contactId?: string;
  leadId?: string;
  recipientName: string;
  email?: string | null;
  phone?: string | null;
  messageChannel: 'email' | 'sms' | null;
  onMessageChannelChange: (channel: 'email' | 'sms' | null) => void;
}) {
  const [page, setPage] = useState(1);
  const [type, setType] = useState('note');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const limit = 12;

  const { data: activities, isLoading } = useCrmActivities({
    ...(leadId ? { leadId } : { contactId }),
    page,
    limit,
  });
  const createActivity = useCreateCrmActivity();

  const typeOptions = useMemo(() => TYPE_OPTIONS, []);

  async function onAddActivity(event: FormEvent) {
    event.preventDefault();
    if (!subject.trim()) {
      notifyTransactionError(
        'Subject required',
        'Add a short subject for this log entry.',
      );
      return;
    }

    try {
      await createActivity.mutateAsync({
        contactId,
        leadId,
        type: type as CreateCrmActivityInput['type'],
        subject: subject.trim(),
        body: body.trim() || undefined,
      });
      setSubject('');
      setBody('');
      setType('note');
      setPage(1);
      notifyTransactionSuccess(
        'Logged',
        'The note was added to this conversation.',
      );
    } catch (error) {
      notifyTransactionError(
        'Could not add note',
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : undefined,
      );
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Conversation log"
          description="Internal notes, follow-ups, calls, and messages with this person"
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!email}
                title={email ? `Email ${email}` : 'No email on file'}
                onClick={() => onMessageChannelChange('email')}
              >
                <Mail className="h-4 w-4" />
                Email
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!phone}
                title={phone ? `SMS ${phone}` : 'No phone on file'}
                onClick={() => onMessageChannelChange('sms')}
              >
                <Smartphone className="h-4 w-4" />
                SMS
              </Button>
            </div>
          }
        />
        <CardBody className="space-y-6">
          <form
            onSubmit={onAddActivity}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-900/40"
          >
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <SearchableSelect
                label="Type"
                value={type}
                onChange={setType}
                options={typeOptions}
              />
              <div>
                <Label htmlFor="crm-log-subject">Subject</Label>
                <Input
                  id="crm-log-subject"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="e.g. Follow-up conversation"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="crm-log-body">Details</Label>
              <Textarea
                id="crm-log-body"
                rows={4}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="What was discussed, next steps, or anything the team should know…"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={createActivity.isPending}>
                Add to log
              </Button>
            </div>
          </form>

          {isLoading ? (
            <p className="text-sm text-slate-500">Loading conversation…</p>
          ) : !activities?.data.length ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-700">
              <MessageSquare className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">
                No notes or messages yet. Log a follow-up or send email / SMS.
              </p>
            </div>
          ) : (
            <ul className="relative space-y-4">
              {activities.data.map((activity, index) => {
                const accent = getActivityTypeAccent(activity.type);
                const isLast = index === activities.data.length - 1;
                return (
                  <li key={activity.id} className="relative flex gap-4">
                    {!isLast ? (
                      <span className="absolute left-5 top-11 h-[calc(100%-0.5rem)] w-px bg-slate-200 dark:bg-slate-700" />
                    ) : null}
                    <CrmActivityIcon type={activity.type} />
                    <div
                      className={cn(
                        'min-w-0 flex-1 rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/50',
                        accent.border,
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {activity.subject}
                          </p>
                          {activity.body ? (
                            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-400">
                              {activity.body}
                            </p>
                          ) : null}
                        </div>
                        <Badge tone="gray" className="shrink-0 capitalize">
                          {getActivityTypeLabel(activity.type)}
                        </Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>{activity.createdByName ?? 'Unknown'}</span>
                        <span>·</span>
                        <span>
                          {new Date(activity.createdAt).toLocaleString()}
                        </span>
                        {activity.leadTitle && !leadId ? (
                          <>
                            <span>·</span>
                            {activity.leadId ? (
                              <Link
                                href={`/dashboard/crm/leads/${activity.leadId}`}
                                className="inline-flex items-center gap-1 text-brand-600 hover:underline"
                              >
                                <FileText className="h-3 w-3" />
                                {activity.leadTitle}
                              </Link>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {activity.leadTitle}
                              </span>
                            )}
                          </>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {activities?.meta && activities.meta.total > 0 ? (
            <Pagination
              page={activities.meta.page}
              totalPages={activities.meta.totalPages}
              total={activities.meta.total}
              pageSize={limit}
              onPageChange={setPage}
              className="border-0 px-0"
            />
          ) : null}
        </CardBody>
      </Card>

      <CrmMessageDialog
        key={messageChannel ?? 'closed'}
        open={messageChannel !== null}
        channel={messageChannel ?? 'email'}
        recipientName={recipientName}
        email={email}
        phone={phone}
        contactId={contactId}
        leadId={leadId}
        onClose={() => onMessageChannelChange(null)}
      />
    </>
  );
}
