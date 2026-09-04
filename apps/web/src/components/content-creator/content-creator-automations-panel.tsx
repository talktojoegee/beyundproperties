'use client';

import {
  useCreateCreatorAutomation,
  useCreatorAutomationRuns,
  useCreatorAutomations,
  useDeleteCreatorAutomation,
  useUpdateCreatorAutomation,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Table,
  Td,
  Textarea,
  Th,
  cn,
  formatDisplayDateTime,
} from '@saas/ui';
import { History, Loader2, Plus, Trash2, Zap } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

const TEMPLATES = [
  {
    id: 'lead-capture',
    name: 'Lead capture — price inquiry',
    triggerType: 'engagement_keyword',
    actionType: 'reply_comment',
    keywords: 'price, cost, buy, how much',
    message:
      'Thanks for reaching out! Check your DMs — we just sent you pricing details. 🙌',
  },
  {
    id: 'welcome',
    name: 'Welcome every comment',
    triggerType: 'engagement_comment',
    actionType: 'reply_comment',
    keywords: '',
    message:
      'Thanks for engaging with us! We appreciate you being part of our community.',
  },
  {
    id: 'notify-team',
    name: 'Notify team on hot lead',
    triggerType: 'engagement_keyword',
    actionType: 'notify_team',
    keywords: 'demo, partnership, enterprise',
    message: 'High-intent engagement detected — review in the inbox.',
  },
] as const;

export function ContentCreatorAutomationsPanel() {
  const { data, isLoading } = useCreatorAutomations();
  const { data: runs, isLoading: runsLoading } = useCreatorAutomationRuns();
  const create = useCreateCreatorAutomation();
  const update = useUpdateCreatorAutomation();
  const remove = useDeleteCreatorAutomation();

  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('price, buy, info');
  const [replyMessage, setReplyMessage] = useState(
    'Thanks for your interest! We will get back to you shortly.',
  );
  const [triggerType, setTriggerType] = useState<
    'engagement_keyword' | 'engagement_comment'
  >('engagement_keyword');
  const [actionType, setActionType] = useState<'reply_comment' | 'notify_team'>(
    'reply_comment',
  );

  const activeCount = useMemo(
    () => data?.items.filter((item) => item.isActive).length ?? 0,
    [data?.items],
  );

  const applyTemplate = (template: (typeof TEMPLATES)[number]) => {
    setName(template.name);
    setKeywords(template.keywords);
    setReplyMessage(template.message);
    setTriggerType(template.triggerType);
    setActionType(template.actionType);
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    await create.mutateAsync({
      name: name.trim(),
      triggerType,
      actionType,
      conditions:
        triggerType === 'engagement_keyword'
          ? {
              keywords: keywords
                .split(',')
                .map((k) => k.trim())
                .filter(Boolean),
              matchMode: 'any',
            }
          : {},
      actionConfig: { message: replyMessage.trim() },
    });
    setName('');
  };

  return (
    <div className="space-y-6">
      <Card className="border-brand-200/60 bg-brand-50/40 dark:border-brand-900/30 dark:bg-brand-950/20">
        <CardBody className="text-sm text-slate-700 dark:text-slate-300">
          <p className="font-medium text-slate-900 dark:text-white">
            What automations do
          </p>
          <p className="mt-2">
            Automations run after each engagement sync. When a comment matches
            your rules, Content Creator can auto-reply publicly or flag your
            team — saving hours on repetitive inbox work while keeping response
            times fast.
          </p>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Enable <strong>Content automations</strong> or{' '}
            <strong>DM automations</strong> in{' '}
            <Link
              href="/dashboard/content-creator/settings?tab=workspace"
              className="font-medium text-brand-600"
            >
              Workspace settings
            </Link>
            . {activeCount} active rule{activeCount === 1 ? '' : 's'}.
          </p>
        </CardBody>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => applyTemplate(template)}
            className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/50 dark:border-slate-800 dark:hover:border-brand-800"
          >
            <p className="font-medium text-slate-900 dark:text-white">
              {template.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {template.triggerType.replace(/_/g, ' ')} →{' '}
              {template.actionType.replace(/_/g, ' ')}
            </p>
          </button>
        ))}
      </div>

      <Card>
        <CardBody className="space-y-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Zap className="h-4 w-4 text-amber-500" />
            Create automation
          </h3>
          <div className="grid gap-3 lg:grid-cols-2">
            <Input
              label="Rule name"
              placeholder="e.g. Price inquiry auto-reply"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div>
              <label className="mb-1 block text-sm font-medium">Trigger</label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={triggerType}
                onChange={(e) =>
                  setTriggerType(
                    e.target.value as
                      | 'engagement_keyword'
                      | 'engagement_comment',
                  )
                }
              >
                <option value="engagement_keyword">Keyword in comment</option>
                <option value="engagement_comment">Any new comment</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Action</label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={actionType}
                onChange={(e) =>
                  setActionType(
                    e.target.value as 'reply_comment' | 'notify_team',
                  )
                }
              >
                <option value="reply_comment">Reply to comment</option>
                <option value="notify_team">Notify team (audit log)</option>
              </select>
            </div>
            {triggerType === 'engagement_keyword' ? (
              <Input
                label="Keywords (comma-separated)"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
              />
            ) : (
              <div />
            )}
            <div className="lg:col-span-2">
              <Textarea
                label="Message"
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <Button
            disabled={create.isPending || !name.trim() || !replyMessage.trim()}
            onClick={handleCreate}
          >
            {create.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Create automation
          </Button>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Trigger</Th>
                <Th>Action</Th>
                <Th>Status</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading automations…" />
              ) : (data?.items.length ?? 0) === 0 ? (
                <EmptyRow colSpan={5} message="No automations configured." />
              ) : (
                data?.items.map((item) => (
                  <tr key={item.id}>
                    <Td className="font-medium">{item.name}</Td>
                    <Td>{item.triggerType.replace(/_/g, ' ')}</Td>
                    <Td>{item.actionType.replace(/_/g, ' ')}</Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() =>
                          update.mutate({
                            id: item.id,
                            isActive: !item.isActive,
                          })
                        }
                        className="inline-flex"
                      >
                        <Badge tone={item.isActive ? 'green' : 'gray'}>
                          {item.isActive ? 'Active' : 'Paused'}
                        </Badge>
                      </button>
                    </Td>
                    <Td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => remove.mutate(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h3 className="mb-4 flex items-center gap-2 font-semibold">
            <History className="h-4 w-4 text-slate-500" />
            Recent runs
          </h3>
          {runsLoading ? (
            <p className="text-sm text-slate-500">Loading run history…</p>
          ) : (runs?.length ?? 0) === 0 ? (
            <p className="text-sm text-slate-500">
              Runs appear here after engagement sync matches an active rule.
              Sync your inbox to test.
            </p>
          ) : (
            <ul className="space-y-2">
              {runs?.map((run) => (
                <li
                  key={run.id}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-sm',
                    run.status === 'success'
                      ? 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-900/40'
                      : run.status === 'failed'
                        ? 'border-rose-200/80 bg-rose-50/50 dark:border-rose-900/40'
                        : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{run.automationName}</span>
                    <span className="text-xs text-slate-500">
                      {formatDisplayDateTime(run.createdAt)}
                    </span>
                  </div>
                  {run.message ? (
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      {run.message}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
