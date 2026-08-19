'use client';

import { ADDON_SLUGS } from '@saas/constants';
import {
  useAddonAccess,
  useApproveWorkflowRequest,
  useClarificationWorkflowRequest,
  useDelegateWorkflowRequest,
  useFinalApproveWorkflowRequest,
  useRejectWorkflowRequest,
  useReturnWorkflowRequest,
  useWorkflowEligibleApprovers,
  useWorkflowType,
} from '@saas/hooks';
import type { WorkflowRequestDetailDto } from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Label,
  SearchableSelect,
  Textarea,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { useMemo, useState } from 'react';
import { AddonSubscriptionPrompt } from '../marketplace/addon-subscription-prompt';
import { workflowErrorMessage } from './workflow-utils';

export function WorkflowApprovalPanel({
  request,
}: {
  request: WorkflowRequestDetailDto;
}) {
  const [comment, setComment] = useState('');
  const [reason, setReason] = useState('');
  const [nextAssigneeId, setNextAssigneeId] = useState('');
  const [delegateEmployeeId, setDelegateEmployeeId] = useState('');
  const [mode, setMode] = useState<
    'approve' | 'final' | 'reject' | 'return' | 'clarify' | 'delegate'
  >('approve');

  const accounting = useAddonAccess(ADDON_SLUGS.ACCOUNTING);
  const { data: workflowType } = useWorkflowType(
    request.workflowTypeId,
    request.status === 'pending_approval',
  );
  const rules = (workflowType?.rules ?? {}) as Record<string, boolean | number>;
  const approve = useApproveWorkflowRequest();
  const finalApprove = useFinalApproveWorkflowRequest();
  const reject = useRejectWorkflowRequest();
  const returnRequest = useReturnWorkflowRequest();
  const clarify = useClarificationWorkflowRequest();
  const delegate = useDelegateWorkflowRequest();

  const approverParams = useMemo(
    () => ({
      workflowTypeId: request.workflowTypeId,
      requestId: request.id,
      amount: request.amount ? Number(request.amount) : undefined,
      currency: request.currency,
      limit: 50,
    }),
    [request.amount, request.currency, request.id, request.workflowTypeId],
  );

  const { data: approvers, isLoading: approversLoading } =
    useWorkflowEligibleApprovers(approverParams, request.status === 'pending_approval');

  const approverOptions = useMemo(
    () =>
      (approvers ?? [])
        .filter((item) => item.id !== request.requesterEmployeeId)
        .map((item) => ({
          value: item.id,
          label: item.fullName,
          description: [item.jobTitle, item.departmentName]
            .filter(Boolean)
            .join(' · '),
        })),
    [approvers, request.requesterEmployeeId],
  );

  if (request.status !== 'pending_approval') {
    return null;
  }

  const requiresAccounting =
    request.requiresFinancialProcessing && workflowType?.requiresAccountingAddon;

  if (requiresAccounting && !accounting.hasAccess && !accounting.isLoading) {
    return (
      <AddonSubscriptionPrompt
        name="Accounting"
        addonSlug={ADDON_SLUGS.ACCOUNTING}
        needsRenewal={accounting.needsRenewal}
        description="Financial workflow types require the Accounting addon before approvals can proceed to ledger processing."
      />
    );
  }

  const lockVersion = request.lockVersion;
  const busy =
    approve.isPending ||
    finalApprove.isPending ||
    reject.isPending ||
    returnRequest.isPending ||
    clarify.isPending ||
    delegate.isPending;

  async function runAction() {
    try {
      if (mode === 'approve') {
        if (!nextAssigneeId) {
          notifyTransactionError('Select the next approver');
          return;
        }
        await approve.mutateAsync({
          id: request.id,
          input: {
            lockVersion,
            nextAssigneeEmployeeId: nextAssigneeId,
            comment: comment || null,
          },
        });
        notifyTransactionSuccess('Request forwarded to next approver');
      } else if (mode === 'final') {
        await finalApprove.mutateAsync({
          id: request.id,
          input: { lockVersion, comment: comment || null },
        });
        notifyTransactionSuccess('Request finally approved');
      } else if (mode === 'reject') {
        if (!reason.trim()) {
          notifyTransactionError('Rejection reason is required');
          return;
        }
        await reject.mutateAsync({
          id: request.id,
          input: { lockVersion, reason },
        });
        notifyTransactionSuccess('Request rejected');
      } else if (mode === 'return') {
        if (!reason.trim()) {
          notifyTransactionError('Return reason is required');
          return;
        }
        await returnRequest.mutateAsync({
          id: request.id,
          input: { lockVersion, reason },
        });
        notifyTransactionSuccess('Request returned to requester');
      } else if (mode === 'clarify') {
        if (!comment.trim()) {
          notifyTransactionError('Clarification comment is required');
          return;
        }
        await clarify.mutateAsync({
          id: request.id,
          input: { lockVersion, comment },
        });
        notifyTransactionSuccess('Clarification requested');
      } else if (mode === 'delegate') {
        if (!delegateEmployeeId) {
          notifyTransactionError('Select a delegate');
          return;
        }
        await delegate.mutateAsync({
          id: request.id,
          input: {
            lockVersion,
            delegateEmployeeId,
            reason: reason || null,
          },
        });
        notifyTransactionSuccess('Request delegated');
      }
      setComment('');
      setReason('');
    } catch (error) {
      notifyTransactionError('Approval failed', workflowErrorMessage(error));
    }
  }

  return (
    <Card>
      <CardHeader title="Approval actions" />
      <CardBody className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button
            variant={mode === 'approve' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setMode('approve')}
          >
            Approve & route
          </Button>
          <Button
            variant={mode === 'final' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setMode('final')}
          >
            Final approve
          </Button>
          {rules.allowReject !== false ? (
            <Button
              variant={mode === 'reject' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('reject')}
            >
              Reject
            </Button>
          ) : null}
          {rules.allowReturn !== false ? (
            <Button
              variant={mode === 'return' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('return')}
            >
              Return
            </Button>
          ) : null}
          <Button
            variant={mode === 'clarify' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setMode('clarify')}
          >
            Request clarification
          </Button>
          {rules.allowDelegation !== false ? (
            <Button
              variant={mode === 'delegate' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setMode('delegate')}
            >
              Delegate
            </Button>
          ) : null}
        </div>

        {mode === 'approve' ? (
          <div>
            <Label>Next approver</Label>
            <SearchableSelect
              value={nextAssigneeId}
              onChange={setNextAssigneeId}
              options={approverOptions}
              disabled={approversLoading || busy}
              placeholder="Select next officer…"
              searchPlaceholder="Search employees…"
              emptyMessage={
                approversLoading ? 'Loading approvers…' : 'No eligible approvers'
              }
            />
          </div>
        ) : null}

        {mode === 'delegate' ? (
          <div>
            <Label>Delegate to</Label>
            <SearchableSelect
              value={delegateEmployeeId}
              onChange={setDelegateEmployeeId}
              options={approverOptions}
              disabled={approversLoading || busy}
              placeholder="Select delegate…"
              searchPlaceholder="Search employees…"
              emptyMessage={
                approversLoading ? 'Loading employees…' : 'No eligible delegates'
              }
            />
          </div>
        ) : null}

        {mode === 'reject' || mode === 'return' || mode === 'delegate' ? (
          <div>
            <Label>{mode === 'delegate' ? 'Reason (optional)' : 'Reason'}</Label>
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              placeholder="Explain your decision…"
            />
          </div>
        ) : null}

        {mode !== 'reject' && mode !== 'return' ? (
          <div>
            <Label>Comment</Label>
            <Textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              placeholder="Add notes for the audit trail…"
            />
          </div>
        ) : null}

        <Button onClick={runAction} disabled={busy}>
          {busy ? 'Processing…' : 'Submit action'}
        </Button>
      </CardBody>
    </Card>
  );
}
