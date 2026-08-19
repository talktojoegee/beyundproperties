'use client';

import { getWorkflowTypeGuidance } from '@saas/constants';
import { useUpdateWorkflowType, useWorkflowTypes } from '@saas/hooks';
import type { WorkflowTypeDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  RichTextEditor,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { useEffect, useState } from 'react';
import { WorkflowTypeGuidance } from './workflow-type-guidance';
import { workflowErrorMessage } from './workflow-utils';

function WorkflowTypeAdminCard({
  type,
  onSaved,
}: {
  type: WorkflowTypeDto;
  onSaved: () => void;
}) {
  const updateType = useUpdateWorkflowType();
  const [description, setDescription] = useState(type.description ?? '');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDescription(type.description ?? '');
    setDirty(false);
  }, [type.description, type.id]);

  return (
    <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {type.name}
            </h3>
            <Badge tone={type.isActive ? 'green' : 'gray'}>
              {type.isActive ? 'Active' : 'Inactive'}
            </Badge>
            {type.requiresFinancialProcessing ? (
              <Badge tone="amber">Financial</Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {type.code} · {type.referencePrefix} · {type.category ?? 'General'}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={updateType.isPending}
          onClick={async () => {
            try {
              await updateType.mutateAsync({
                id: type.id,
                input: { isActive: !type.isActive },
              });
              notifyTransactionSuccess(
                type.isActive
                  ? 'Workflow type deactivated'
                  : 'Workflow type activated',
              );
              onSaved();
            } catch (error) {
              notifyTransactionError(
                'Could not update workflow type',
                workflowErrorMessage(error),
              );
            }
          }}
        >
          {type.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      </div>

      <div className="mt-4 space-y-3">
        <RichTextEditor
          label="Type explanation"
          value={description}
          onChange={(value) => {
            setDescription(value);
            setDirty(true);
          }}
          placeholder="Brief explanation shown to requesters when they select this workflow type…"
        />
        <WorkflowTypeGuidance
          code={type.code}
          description={
            description ||
            getWorkflowTypeGuidance(type.code, type.description) ||
            undefined
          }
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            disabled={!dirty || updateType.isPending}
            onClick={async () => {
              try {
                await updateType.mutateAsync({
                  id: type.id,
                  input: { description: description || null },
                });
                notifyTransactionSuccess('Type explanation saved');
                setDirty(false);
                onSaved();
              } catch (error) {
                notifyTransactionError(
                  'Could not save explanation',
                  workflowErrorMessage(error),
                );
              }
            }}
          >
            Save explanation
          </Button>
        </div>
      </div>
    </div>
  );
}

export function WorkflowTypesPanel() {
  const { data: types, isLoading, refetch } = useWorkflowTypes(true, true);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  const visibleTypes = (types ?? []).filter(
    (type) => type.code !== 'LEAVE_REQUEST',
  );

  return (
    <Card>
      <CardHeader
        title="Workflow types"
        description="Configure the explanation text requesters see for each workflow type. Leave management stays under HR."
      />
      <CardBody className="space-y-4">
        {visibleTypes.length === 0 ? (
          <p className="text-sm text-slate-500">
            No workflow types yet. They are created when the Workflow addon is
            installed.
          </p>
        ) : (
          visibleTypes.map((type) => (
            <WorkflowTypeAdminCard
              key={type.id}
              type={type}
              onSaved={() => void refetch()}
            />
          ))
        )}
      </CardBody>
    </Card>
  );
}
