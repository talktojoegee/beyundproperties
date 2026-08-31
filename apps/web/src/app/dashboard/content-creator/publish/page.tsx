'use client';

import {
  useCancelCreatorSchedule,
  useCreatorPosts,
  useCreatorPublishStatus,
  usePublishCreatorPost,
  useRetryCreatorPost,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_LABELS,
  CreatorSocialPlatform,
} from '@saas/constants';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Table,
  Td,
  Th,
} from '@saas/ui';
import {
  CalendarClock,
  Loader2,
  RefreshCw,
  Rocket,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { Fragment, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

function statusTone(
  status: string,
): 'gray' | 'green' | 'blue' | 'red' | 'amber' {
  switch (status) {
    case 'published':
      return 'green';
    case 'scheduled':
      return 'blue';
    case 'failed':
      return 'red';
    case 'publishing':
      return 'amber';
    default:
      return 'gray';
  }
}

function PublishStatusPanel({ postId }: { postId: string }) {
  const { data, isLoading } = useCreatorPublishStatus(postId);
  const retry = useRetryCreatorPost();
  const cancel = useCancelCreatorSchedule();

  if (isLoading || !data) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading publish status…
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">Targets:</span>
        <Badge tone="green">{data.summary.published} published</Badge>
        {data.summary.failed > 0 ? (
          <Badge tone="red">{data.summary.failed} failed</Badge>
        ) : null}
        {data.summary.pending > 0 ? (
          <Badge tone="amber">{data.summary.pending} pending</Badge>
        ) : null}
      </div>
      <ul className="space-y-1 text-sm">
        {data.targets.map((target) => (
          <li key={target.id} className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(target.status)}>{target.status}</Badge>
            <span>
              {
                CREATOR_PLATFORM_LABELS[
                  target.platform as CreatorSocialPlatform
                ]
              }
              {' — '}
              {target.account.displayName ?? target.account.username}
            </span>
            {target.errorMessage ? (
              <span className="text-red-600">{target.errorMessage}</span>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 pt-1">
        {data.summary.failed > 0 ? (
          <Button
            size="sm"
            variant="outline"
            disabled={retry.isPending}
            onClick={() => retry.mutate(postId)}
          >
            {retry.isPending ? (
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="mr-1 h-3 w-3" />
            )}
            Retry failed
          </Button>
        ) : null}
        {data.status === 'scheduled' ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate(postId)}
          >
            {cancel.isPending ? (
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <XCircle className="mr-1 h-3 w-3" />
            )}
            Cancel schedule
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export default function PublishQueuePage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { data, isLoading } = useCreatorPosts({
    status: undefined,
    limit: 50,
  });
  const publish = usePublishCreatorPost();

  const queueItems =
    data?.items.filter((post) =>
      ['draft', 'scheduled', 'publishing', 'failed', 'published'].includes(
        post.status,
      ),
    ) ?? [];

  const actionable = queueItems.filter((post) =>
    ['draft', 'scheduled', 'failed', 'publishing'].includes(post.status),
  );

  return (
    <ContentCreatorAddonGate
      title="Publish"
      description="Review drafts, publish immediately, and track multi-platform delivery."
      action={
        <Button asChild>
          <Link href="/dashboard/content-creator/create">Create content</Link>
        </Button>
      }
    >
      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th>Content</Th>
                <Th>Platforms</Th>
                <Th>Status</Th>
                <Th>Schedule</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading publish queue…" />
              ) : actionable.length === 0 ? (
                <EmptyRow
                  colSpan={5}
                  message="No drafts or scheduled posts. Create content to publish."
                />
              ) : (
                actionable.map((post) => (
                  <Fragment key={post.id}>
                    <tr>
                      <Td>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {post.title ?? 'Untitled'}
                        </p>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1">
                          {post.variants.map((variant) => (
                            <Badge key={variant.id} tone="brand">
                              {
                                CREATOR_PLATFORM_LABELS[
                                  variant.platform as CreatorSocialPlatform
                                ]
                              }
                            </Badge>
                          ))}
                        </div>
                      </Td>
                      <Td>
                        <Badge tone={statusTone(post.status)}>
                          {post.status}
                        </Badge>
                      </Td>
                      <Td className="text-sm text-slate-500">
                        {post.scheduledAt
                          ? new Date(post.scheduledAt).toLocaleString()
                          : '—'}
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <Button asChild size="sm" variant="ghost">
                            <Link
                              href={`/dashboard/content-creator/create?id=${post.id}`}
                            >
                              Edit
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={
                              publish.isPending ||
                              post.status === 'publishing' ||
                              post.status === 'scheduled'
                            }
                            onClick={async () => {
                              await publish.mutateAsync({ id: post.id });
                              setExpandedId(post.id);
                            }}
                          >
                            {publish.isPending ? (
                              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            ) : (
                              <Rocket className="mr-1 h-3 w-3" />
                            )}
                            Publish now
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedId((current) =>
                                current === post.id ? null : post.id,
                              )
                            }
                          >
                            <CalendarClock className="h-4 w-4" />
                          </Button>
                        </div>
                      </Td>
                    </tr>
                    {expandedId === post.id ? (
                      <tr>
                        <Td colSpan={5}>
                          <PublishStatusPanel postId={post.id} />
                        </Td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </ContentCreatorAddonGate>
  );
}
