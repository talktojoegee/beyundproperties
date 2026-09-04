'use client';

import {
  useCreatorEngagement,
  useCreatorEngagementSummary,
  useReplyCreatorEngagement,
  useSyncCreatorEngagement,
  useUpdateCreatorEngagement,
  type CreatorEngagementSyncResultDto,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Badge, Button, Card, CardBody, Input, Textarea, cn } from '@saas/ui';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Reply,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

function statusTone(
  status: string,
): 'gray' | 'green' | 'blue' | 'red' | 'amber' {
  switch (status) {
    case 'unread':
      return 'amber';
    case 'replied':
      return 'green';
    case 'archived':
      return 'gray';
    default:
      return 'blue';
  }
}

function SyncFeedback({
  result,
  onDismiss,
}: {
  result: CreatorEngagementSyncResultDto;
  onDismiss: () => void;
}) {
  const hasIssues = result.accounts.some(
    (account) => account.error || account.hint,
  );

  return (
    <Card
      className={cn(
        'mb-4 border',
        result.imported > 0
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/20'
          : hasIssues
            ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20'
            : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/40',
      )}
    >
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium text-slate-900 dark:text-white">
              {result.imported > 0
                ? `Synced ${result.imported} comment${result.imported === 1 ? '' : 's'}`
                : 'Sync completed — no new comments found'}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Checked {result.connectedAccountCount} connected account
              {result.connectedAccountCount === 1 ? '' : 's'}.
              {(result.automationRuns ?? 0) > 0
                ? ` ${result.automationRuns} automation${result.automationRuns === 1 ? '' : 's'} ran.`
                : ''}
            </p>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
            Dismiss
          </Button>
        </div>

        {result.accounts.length > 0 ? (
          <div className="space-y-2">
            {result.accounts.map((account) => (
              <div
                key={account.accountId}
                className="rounded-xl border border-white/70 bg-white/80 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {account.displayName ??
                      CREATOR_PLATFORM_LABELS[
                        account.platform as CreatorSocialPlatform
                      ]}
                  </span>
                  <Badge tone="gray">{account.accountStatus}</Badge>
                  {account.imported > 0 ? (
                    <Badge tone="green">{account.imported} imported</Badge>
                  ) : null}
                  {account.commentsFetched != null &&
                  account.commentsFetched > 0 ? (
                    <Badge tone="blue">
                      {account.commentsFetched} fetched from API
                    </Badge>
                  ) : null}
                  {account.publishedPostCount > 0 ? (
                    <Badge tone="gray">
                      {account.publishedPostCount} post
                      {account.publishedPostCount === 1 ? '' : 's'} checked
                    </Badge>
                  ) : null}
                </div>
                {account.error ? (
                  <p className="mt-1 text-rose-700 dark:text-rose-300">
                    {account.error}
                  </p>
                ) : null}
                {account.hint ? (
                  <p className="mt-1 text-slate-600 dark:text-slate-400">
                    {account.hint}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

function EngagementEmptyState() {
  return (
    <Card>
      <CardBody className="space-y-4 py-10">
        <div className="text-center">
          <MessageCircle className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            No comments in your inbox yet
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
            Comments only appear here when they are on posts published through
            Content Creator. Native Facebook posts (published directly on
            Facebook) are not synced.
          </p>
        </div>

        <div className="mx-auto max-w-lg space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-left dark:border-slate-800 dark:bg-slate-900/50">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Checklist
          </p>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <span>
                Connect your Facebook Page under{' '}
                <Link
                  href="/dashboard/content-creator/social-accounts/connect"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Social accounts
                </Link>
                .
              </span>
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <span>
                Publish the post from Content Creator (not only on Facebook
                directly).
              </span>
            </li>
            <li className="flex gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>
                For comment sync, Meta must approve{' '}
                <code className="rounded bg-slate-200 px-1 py-0.5 text-xs dark:bg-slate-800">
                  pages_read_user_content
                </code>{' '}
                and{' '}
                <code className="rounded bg-slate-200 px-1 py-0.5 text-xs dark:bg-slate-800">
                  pages_read_engagement
                </code>{' '}
                — update scopes in your environment, restart the API, then
                reconnect Facebook.
              </span>
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <span>
                Click Sync now after commenting on the published post.
              </span>
            </li>
          </ul>
        </div>
      </CardBody>
    </Card>
  );
}

export default function EngagementInboxPage() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] =
    useState<CreatorEngagementSyncResultDto | null>(null);

  const { data: summary } = useCreatorEngagementSummary();
  const { data, isLoading, refetch } = useCreatorEngagement({
    status: status || undefined,
    search: search || undefined,
    limit: 30,
  });
  const sync = useSyncCreatorEngagement();
  const markRead = useUpdateCreatorEngagement();
  const reply = useReplyCreatorEngagement();

  const unreadCount = summary?.unread ?? 0;

  const platformCards = useMemo(
    () => (summary?.byPlatform ?? []).slice(0, 3),
    [summary?.byPlatform],
  );

  const handleSync = async () => {
    const result = await sync.mutateAsync();
    setLastSyncResult(result);
  };

  const handleReply = async (id: string) => {
    const message = replyDrafts[id]?.trim();
    if (!message) return;
    await reply.mutateAsync({ id, message });
    setReplyDrafts((current) => ({ ...current, [id]: '' }));
    setActiveReplyId(null);
  };

  return (
    <ContentCreatorAddonGate
      title="Engagement"
      description="Unified inbox for comments and replies on published content."
      action={
        <Button
          variant="outline"
          disabled={sync.isPending}
          onClick={() => void handleSync()}
        >
          {sync.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Sync now
        </Button>
      }
    >
      {lastSyncResult ? (
        <SyncFeedback
          result={lastSyncResult}
          onDismiss={() => setLastSyncResult(null)}
        />
      ) : null}

      <div className="mb-4 grid gap-4 md:grid-cols-4">
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Unread</p>
            <p className="text-2xl font-semibold text-slate-900 dark:text-white">
              {unreadCount}
            </p>
          </CardBody>
        </Card>
        {platformCards.map((row) => (
          <Card key={row.platform}>
            <CardBody>
              <p className="text-sm text-slate-500">{row.label}</p>
              <p className="text-2xl font-semibold">{row.count}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="mb-4">
        <CardBody className="flex flex-col gap-3 sm:flex-row">
          <Input
            placeholder="Search messages or authors…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="sm:max-w-xs"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-950"
          >
            <option value="">All statuses</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
            <option value="replied">Replied</option>
            <option value="archived">Archived</option>
          </select>
          <Button variant="ghost" onClick={() => refetch()}>
            Refresh
          </Button>
        </CardBody>
      </Card>

      <div className="space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
          </div>
        ) : (data?.items.length ?? 0) === 0 ? (
          <EngagementEmptyState />
        ) : (
          data?.items.map((item) => (
            <Card key={item.id}>
              <CardBody className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-900">
                      <MessageCircle className="h-5 w-5 text-slate-500" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {item.authorName ?? item.authorUsername ?? 'Unknown'}
                        </p>
                        <Badge tone={statusTone(item.status)}>
                          {item.status}
                        </Badge>
                        <Badge tone="brand">
                          {
                            CREATOR_PLATFORM_LABELS[
                              item.platform as CreatorSocialPlatform
                            ]
                          }
                        </Badge>
                        <Badge tone="gray">{item.type}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.account.displayName ?? item.account.username} ·{' '}
                        {new Date(item.externalCreatedAt).toLocaleString()}
                        {item.post?.title ? ` · ${item.post.title}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {item.status === 'unread' ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={markRead.isPending}
                        onClick={() =>
                          markRead.mutate({ id: item.id, status: 'read' })
                        }
                      >
                        Mark read
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={markRead.isPending}
                      onClick={() =>
                        markRead.mutate({ id: item.id, status: 'archived' })
                      }
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                  {item.message}
                </p>

                {item.replyMessage ? (
                  <div className="rounded-xl border border-green-200 bg-green-50/50 p-3 text-sm dark:border-green-900/40 dark:bg-green-950/20">
                    <p className="mb-1 font-medium text-green-800 dark:text-green-300">
                      Your reply
                    </p>
                    <p>{item.replyMessage}</p>
                  </div>
                ) : item.status !== 'replied' ? (
                  activeReplyId === item.id ? (
                    <div className="space-y-2">
                      <Textarea
                        rows={3}
                        value={replyDrafts[item.id] ?? ''}
                        onChange={(event) =>
                          setReplyDrafts((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                        placeholder="Write a reply…"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={
                            reply.isPending || !replyDrafts[item.id]?.trim()
                          }
                          onClick={() => handleReply(item.id)}
                        >
                          {reply.isPending ? (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          ) : (
                            <Reply className="mr-1 h-3 w-3" />
                          )}
                          Send reply
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setActiveReplyId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveReplyId(item.id)}
                    >
                      <Reply className="mr-2 h-4 w-4" />
                      Reply
                    </Button>
                  )
                ) : null}
              </CardBody>
            </Card>
          ))
        )}
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Facebook comments sync for posts published from Content Creator when
        your Page is connected with{' '}
        <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">
          pages_read_user_content
        </code>{' '}
        and{' '}
        <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">
          pages_read_engagement
        </code>
        . LinkedIn and Instagram inbox sync is not available yet.
      </p>
    </ContentCreatorAddonGate>
  );
}
