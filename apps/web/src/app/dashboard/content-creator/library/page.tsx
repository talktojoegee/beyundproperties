'use client';

import {
  useCreatorPosts,
  useDeleteCreatorPost,
  useDuplicateCreatorPost,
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
  Input,
  Pagination,
  Table,
  Td,
  Th,
} from '@saas/ui';
import {
  Copy,
  FileText,
  Lightbulb,
  Pencil,
  Plus,
  Recycle,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import {
  CreatorAssetThumbnail,
  CreatorContentTypeBadge,
} from '../../../../components/content-creator/creator-asset-viewer';
import {
  getPostPrimaryAsset,
  getPostPromptExcerpt,
  parseStudioMetadata,
} from '../../../../components/content-creator/creator-asset-utils';

const PAGE_SIZE = 20;

const statuses = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'published', label: 'Published' },
  { value: 'failed', label: 'Failed' },
];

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
    case 'pending_review':
      return 'amber';
    default:
      return 'gray';
  }
}

export default function ContentLibraryPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useCreatorPosts({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    status: status || undefined,
    origin: 'library',
  });
  const duplicate = useDuplicateCreatorPost();
  const remove = useDeleteCreatorPost();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [status]);

  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  // Client-side safety net: never surface studio generations in Content Library.
  const items = (data?.items ?? []).filter(
    (post) => !parseStudioMetadata(post.metadata),
  );

  return (
    <ContentCreatorAddonGate
      title="Content library"
      description="Posts and copy from Create Content, AI Writer, Ideas, and Repurpose. Studio generations live in their own studio libraries."
      action={
        <Button asChild>
          <Link href="/dashboard/content-creator/create">
            <Plus className="mr-2 h-4 w-4" />
            Create content
          </Link>
        </Button>
      }
    >
      <Card className="mb-4">
        <CardBody className="flex flex-col gap-3 sm:flex-row">
          <Input
            placeholder="Search by title…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="sm:max-w-xs"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-950"
          >
            {statuses.map((item) => (
              <option key={item.value || 'all'} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <Th className="w-14">S/N</Th>
                <Th>Content</Th>
                <Th>Type</Th>
                <Th>Platforms</Th>
                <Th>Status</Th>
                <Th>Updated</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading content…" />
              ) : items.length === 0 ? (
                <EmptyRow
                  colSpan={7}
                  message="No content yet. Create your first post with AI Writer or start from scratch."
                />
              ) : (
                items.map((post, index) => {
                  const asset = getPostPrimaryAsset(post);
                  const excerpt = getPostPromptExcerpt(post);
                  const serial = (page - 1) * PAGE_SIZE + index + 1;

                  return (
                    <tr key={post.id} className="group">
                      <Td className="text-sm tabular-nums text-slate-500">
                        {serial}
                      </Td>
                      <Td>
                        <Link
                          href={`/dashboard/content-creator/library/${post.id}`}
                          className="flex min-w-0 items-center gap-3 rounded-lg transition hover:text-brand-600 dark:hover:text-brand-300"
                        >
                          {asset ? (
                            <CreatorAssetThumbnail
                              asset={asset}
                              alt={excerpt}
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900">
                              <FileText className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
                              {excerpt}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 capitalize">
                              {post.contentType}
                            </p>
                          </div>
                        </Link>
                      </Td>
                      <Td>
                        <CreatorContentTypeBadge
                          contentType={post.contentType}
                        />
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
                        {new Date(post.updatedAt).toLocaleString()}
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          <Link
                            href={`/dashboard/content-creator/create/from-source?postId=${post.id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                            title="Generate from source"
                          >
                            <Lightbulb className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/dashboard/content-creator/create/repurpose?postId=${post.id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                            title="Repurpose"
                          >
                            <Recycle className="h-4 w-4" />
                          </Link>
                          <Button asChild size="sm" variant="ghost">
                            <Link
                              href={`/dashboard/content-creator/create?id=${post.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={duplicate.isPending}
                            onClick={() => duplicate.mutate(post.id)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={remove.isPending}
                            onClick={() => remove.mutate(post.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
          {total > 0 ? (
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          ) : null}
        </CardBody>
      </Card>
    </ContentCreatorAddonGate>
  );
}
