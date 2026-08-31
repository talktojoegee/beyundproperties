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
import { useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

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
  const [status, setStatus] = useState('');
  const { data, isLoading } = useCreatorPosts({
    search,
    status: status || undefined,
  });
  const duplicate = useDuplicateCreatorPost();
  const remove = useDeleteCreatorPost();

  return (
    <ContentCreatorAddonGate
      title="Content library"
      description="Search, edit, duplicate, and manage your content."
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
                <Th>Title</Th>
                <Th>Platforms</Th>
                <Th>Status</Th>
                <Th>Updated</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading content…" />
              ) : (data?.items.length ?? 0) === 0 ? (
                <EmptyRow
                  colSpan={5}
                  message="No content yet. Create your first post with AI or start from scratch."
                />
              ) : (
                data?.items.map((post) => (
                  <tr key={post.id}>
                    <Td>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-slate-400" />
                        <span className="font-medium text-slate-900 dark:text-white">
                          {post.title ?? 'Untitled'}
                        </span>
                      </div>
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
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </ContentCreatorAddonGate>
  );
}
