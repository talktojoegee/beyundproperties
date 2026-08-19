'use client';

import {
  useCancelWorkflowRequest,
  useSubmitWorkflowRequest,
  useWorkflowEligibleApprovers,
  useWorkflowRequest,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Label,
  RichTextContent,
  SearchableSelect,
  Textarea,
  formatDisplayDate,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { WorkflowApprovalPanel } from './workflow-approval-panel';
import { WorkflowAttachmentsPanel } from './workflow-attachments-panel';
import { WorkflowAuditTrailPanel } from './workflow-audit-trail-panel';
import { WorkflowChainPanel } from './workflow-chain-panel';
import { WorkflowStatusBadge, formatWorkflowAmount } from './workflow-shared';
import { workflowErrorMessage } from './workflow-utils';

export function WorkflowRequestDetailView({ id }: { id: string }) {
  const { data: request, isLoading, isError } = useWorkflowRequest(id, true);
  const submitRequest = useSubmitWorkflowRequest();
  const cancelRequest = useCancelWorkflowRequest();
  const [firstAssigneeId, setFirstAssigneeId] = useState('');
  const [submitComment, setSubmitComment] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const approverParams = useMemo(
    () =>
      request
        ? {
            workflowTypeId: request.workflowTypeId,
            requestId: request.id,
            amount: request.amount ? Number(request.amount) : undefined,
            currency: request.currency,
            limit: 50,
          }
        : null,
    [request],
  );

  const { data: approvers, isLoading: approversLoading } =
    useWorkflowEligibleApprovers(
      approverParams,
      Boolean(request && ['draft', 'returned'].includes(request.status)),
    );

  const approverOptions = useMemo(
    () =>
      (approvers ?? [])
        .filter((item) => item.id !== request?.requesterEmployeeId)
        .map((item) => ({
          value: item.id,
          label: item.fullName,
          description: [item.jobTitle, item.departmentName]
            .filter(Boolean)
            .join(' · '),
        })),
    [approvers, request?.requesterEmployeeId],
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <Card>
        <CardBody>
          <p className="text-sm text-slate-500">Workflow request not found.</p>
          <Link
            href="/dashboard/workflow/requests"
            className="mt-3 inline-block text-sm font-medium text-brand-600"
          >
            Back to requests
          </Link>
        </CardBody>
      </Card>
    );
  }

  const canEdit = ['draft', 'returned'].includes(request.status);
  const canSubmit = canEdit;
  const canCancel = ['draft', 'returned', 'pending_approval'].includes(
    request.status,
  );

  async function handleSubmit() {
    if (!request) return;
    try {
      if (!firstAssigneeId) {
        notifyTransactionError('Select the first approver');
        return;
      }
      await submitRequest.mutateAsync({
        id: request.id,
        input: {
          lockVersion: request.lockVersion,
          firstAssigneeEmployeeId: firstAssigneeId,
          comment: submitComment || null,
        },
      });
      notifyTransactionSuccess('Request submitted');
    } catch (error) {
      notifyTransactionError('Could not submit request', workflowErrorMessage(error));
    }
  }

  async function handleCancel() {
    if (!request) return;
    try {
      await cancelRequest.mutateAsync({
        id: request.id,
        input: {
          lockVersion: request.lockVersion,
          reason: cancelReason || null,
        },
      });
      notifyTransactionSuccess('Request cancelled');
    } catch (error) {
      notifyTransactionError('Could not cancel request', workflowErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand-600">
            {request.referenceNumber}
          </p>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {request.title}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <WorkflowStatusBadge status={request.status} />
            <span className="text-sm text-slate-500">
              {request.workflowTypeName}
            </span>
          </div>
        </div>
        {canEdit ? (
          <Link href={`/dashboard/workflow/requests/${request.id}/edit`}>
            <Button variant="secondary">Edit draft</Button>
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Request details" />
            <CardBody className="space-y-3 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-slate-500">Requester</p>
                  <p className="font-medium">{request.requesterName ?? '—'}</p>
                </div>
                <div>
                  <p className="text-slate-500">Current assignee</p>
                  <p className="font-medium">
                    {request.currentAssigneeName ?? '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Amount</p>
                  <p className="font-medium">
                    {formatWorkflowAmount(request.amount, request.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Financial status</p>
                  <p className="font-medium">
                    {request.financialStatus.replace(/_/g, ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Submitted</p>
                  <p className="font-medium">
                    {request.submittedAt
                      ? formatDisplayDate(request.submittedAt)
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Finally approved</p>
                  <p className="font-medium">
                    {request.finallyApprovedAt
                      ? formatDisplayDate(request.finallyApprovedAt)
                      : '—'}
                  </p>
                </div>
              </div>
              {request.description ? (
                <div>
                  <p className="text-slate-500">Description</p>
                  {/<\/?[a-z][\s\S]*>/i.test(request.description) ? (
                    <RichTextContent
                      html={request.description}
                      className="mt-1 text-sm text-slate-700 dark:text-slate-200"
                    />
                  ) : (
                    <p className="mt-1 whitespace-pre-wrap">{request.description}</p>
                  )}
                </div>
              ) : null}
            </CardBody>
          </Card>

          <WorkflowAttachmentsPanel attachments={request.attachments ?? []} />

          <WorkflowChainPanel steps={request.steps} />

          <WorkflowAuditTrailPanel actions={request.actions} />
        </div>

        <div className="space-y-6">
          <WorkflowApprovalPanel request={request} />

          {canSubmit ? (
            <Card>
              <CardHeader title="Submit for approval" />
              <CardBody className="space-y-4">
                <div>
                  <Label>First approver</Label>
                  <SearchableSelect
                    value={firstAssigneeId}
                    onChange={setFirstAssigneeId}
                    options={approverOptions}
                    disabled={approversLoading || submitRequest.isPending}
                    placeholder="Select first officer…"
                    searchPlaceholder="Search employees…"
                    emptyMessage={
                      approversLoading
                        ? 'Loading approvers…'
                        : 'No eligible approvers'
                    }
                  />
                </div>
                <div>
                  <Label>Comment</Label>
                  <Textarea
                    value={submitComment}
                    onChange={(event) => setSubmitComment(event.target.value)}
                    rows={3}
                  />
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={submitRequest.isPending}
                >
                  Submit
                </Button>
              </CardBody>
            </Card>
          ) : null}

          {canCancel ? (
            <Card>
              <CardHeader title="Cancel request" />
              <CardBody className="space-y-4">
                <Textarea
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  rows={3}
                  placeholder="Optional cancellation reason…"
                />
                <Button
                  variant="secondary"
                  onClick={handleCancel}
                  disabled={cancelRequest.isPending}
                >
                  Cancel request
                </Button>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
