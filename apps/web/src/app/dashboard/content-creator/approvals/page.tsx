'use client';

import {
  useApproveCreatorPost,
  useCreatorApprovals,
  useRejectCreatorPost,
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
import { Check, Loader2, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

export default function ApprovalsPage() {
  const { data, isLoading, refetch } = useCreatorApprovals('pending_review');
  const approve = useApproveCreatorPost();
  const reject = useRejectCreatorPost();
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>(
    {},
  );

  const handleApprove = async (id: string) => {
    await approve.mutateAsync({ id });
    refetch();
  };

  const handleReject = async (id: string) => {
    await reject.mutateAsync({ id, reason: rejectReasons[id] });
    refetch();
  };

  return (
    <ContentCreatorAddonGate
      title="Approvals"
      description="Review and approve content before it goes live."
    >
      <Card>
        <CardBody>
          <Table>
            <thead>
              <tr>
                <Th>Post</Th>
                <Th>Platforms</Th>
                <Th>Campaign</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={4} message="Loading approval queue…" />
              ) : (data?.items.length ?? 0) === 0 ? (
                <EmptyRow colSpan={4} message="No posts pending approval." />
              ) : (
                data?.items.map((item) => (
                  <tr key={item.id}>
                    <Td>
                      <Link
                        href={`/dashboard/content-creator/create?id=${item.id}`}
                        className="font-medium text-brand-600 hover:underline"
                      >
                        {item.title ?? 'Untitled'}
                      </Link>
                    </Td>
                    <Td>
                      {item.platforms
                        .map(
                          (p) =>
                            CREATOR_PLATFORM_LABELS[
                              p as CreatorSocialPlatform
                            ] ?? p,
                        )
                        .join(', ')}
                    </Td>
                    <Td>{item.campaign?.name ?? '—'}</Td>
                    <Td>
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={approve.isPending}
                            onClick={() => handleApprove(item.id)}
                          >
                            <Check className="mr-1 h-3 w-3" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={reject.isPending}
                            onClick={() => handleReject(item.id)}
                          >
                            <X className="mr-1 h-3 w-3" />
                            Reject
                          </Button>
                        </div>
                        <Input
                          placeholder="Rejection reason (optional)"
                          value={rejectReasons[item.id] ?? ''}
                          onChange={(e) =>
                            setRejectReasons((c) => ({
                              ...c,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="max-w-xs"
                        />
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
      {(approve.isPending || reject.isPending) && (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Updating…
        </div>
      )}
    </ContentCreatorAddonGate>
  );
}
