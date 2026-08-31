'use client';

import {
  useCreateCreatorCampaign,
  useCreatorCampaigns,
  useDeleteCreatorCampaign,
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
  Th,
} from '@saas/ui';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

export default function CampaignsPage() {
  const { data, isLoading } = useCreatorCampaigns();
  const create = useCreateCreatorCampaign();
  const remove = useDeleteCreatorCampaign();
  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) return;
    await create.mutateAsync({
      name: name.trim(),
      objective: objective.trim() || undefined,
      status: 'active',
    });
    setName('');
    setObjective('');
  };

  return (
    <ContentCreatorAddonGate
      title="Campaigns"
      description="Organize multi-post campaigns with objectives and tracking."
      action={
        <Button
          disabled={create.isPending || !name.trim()}
          onClick={handleCreate}
        >
          {create.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Plus className="mr-2 h-4 w-4" />
          )}
          Create campaign
        </Button>
      }
    >
      <Card className="mb-6">
        <CardBody className="flex flex-wrap gap-3">
          <Input
            placeholder="Campaign name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="max-w-xs"
          />
          <Input
            placeholder="Objective (optional)"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            className="max-w-sm"
          />
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Status</Th>
                <Th>Posts</Th>
                <Th>Published</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={5} message="Loading campaigns…" />
              ) : (data?.items.length ?? 0) === 0 ? (
                <EmptyRow colSpan={5} message="No campaigns yet." />
              ) : (
                data?.items.map((campaign) => (
                  <tr key={campaign.id}>
                    <Td className="font-medium">{campaign.name}</Td>
                    <Td>
                      <Badge tone="brand">{campaign.status}</Badge>
                    </Td>
                    <Td>{campaign.postCount}</Td>
                    <Td>{campaign.postStats.published ?? 0}</Td>
                    <Td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => remove.mutate(campaign.id)}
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
    </ContentCreatorAddonGate>
  );
}
