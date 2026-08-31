'use client';

import {
  useCreatorEngagement,
  useCreatorEngagementSummary,
  useReplyCreatorEngagement,
  useSyncCreatorEngagement,
  useUpdateCreatorEngagement,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Badge, Button, Card, CardBody, Input, Textarea } from '@saas/ui';
import {
  Archive,
  Loader2,
  MessageCircle,
  RefreshCw,
  Reply,
} from 'lucide-react';
import { useState } from 'react';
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

export default function EngagementInboxPage() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);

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
          onClick={() => sync.mutate()}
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
      <div className="mb-4 grid gap-4 md:grid-cols-4">
        <Card>
          <CardBody>
            <p className="text-sm text-slate-500">Unread</p>
            <p className="text-2xl font-semibold text-slate-900 dark:text-white">
              {unreadCount}
            </p>
          </CardBody>
        </Card>
        {(summary?.byPlatform ?? []).slice(0, 3).map((row) => (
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
          <Card>
            <CardBody>
              <p className="py-10 text-center text-sm text-slate-400">
                No engagement yet. Publish content to Facebook, then sync to
                pull comments.
              </p>
            </CardBody>
          </Card>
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
        Facebook page comments are supported when accounts are connected with
        engagement permissions. Instagram, LinkedIn, and X inboxes require
        provider configuration.
      </p>
    </ContentCreatorAddonGate>
  );
}
