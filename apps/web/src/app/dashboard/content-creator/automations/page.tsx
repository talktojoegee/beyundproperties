'use client';

import {
  useCreateCreatorAutomation,
  useCreatorAutomations,
  useDeleteCreatorAutomation,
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
import { Loader2, Plus, Trash2, Zap } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

export default function AutomationsPage() {
  const { data, isLoading } = useCreatorAutomations();
  const create = useCreateCreatorAutomation();
  const remove = useDeleteCreatorAutomation();
  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('price, buy, info');

  const handleCreate = async () => {
    if (!name.trim()) return;
    await create.mutateAsync({
      name: name.trim(),
      triggerType: 'engagement_keyword',
      actionType: 'reply_comment',
      conditions: {
        keywords: keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
      },
      actionConfig: {
        message: 'Thanks for your interest! We will get back to you shortly.',
      },
    });
    setName('');
  };

  return (
    <ContentCreatorAddonGate
      title="Automations"
      description="Keyword triggers and automated engagement responses."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/settings">
            Enable in settings
          </Link>
        </Button>
      }
    >
      <Card className="mb-6">
        <CardBody className="space-y-3">
          <h3 className="flex items-center gap-2 font-semibold">
            <Zap className="h-4 w-4 text-amber-500" />
            New keyword automation
          </h3>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Automation name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="max-w-xs"
            />
            <Input
              placeholder="Keywords (comma-separated)"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              className="max-w-sm"
            />
            <Button
              disabled={create.isPending || !name.trim()}
              onClick={handleCreate}
            >
              {create.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Create
            </Button>
          </div>
          <p className="text-sm text-slate-500">
            Enable CONTENT_AUTOMATIONS or DM_AUTOMATIONS in Settings before
            creating rules.
          </p>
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
                      <Badge tone={item.isActive ? 'green' : 'gray'}>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </Badge>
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
    </ContentCreatorAddonGate>
  );
}
